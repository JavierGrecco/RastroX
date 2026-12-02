#!/usr/bin/env node
/**
 * Deterministic Android WebView regression test for the RastroX map tile path.
 * It opens Explore places and fails the tile fetch() request while allowing the
 * subsequent direct <img> request to receive a tiny test PNG. This exercises
 * the CORS/fallback branch without depending on public OSM availability.
 */
import {writeFile} from 'node:fs/promises';

const DEVTOOLS_URL = 'http://127.0.0.1:9222/json/list';
const TILE_PREFIX = 'https://tile.openstreetmap.org/';
const TEST_PNG = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/Z0sAAAAASUVORK5CYII=';

let socket;
let nextId = 0;
let currentTarget = null;
let fetchInterceptionEnabled = false;
const COMMAND_TIMEOUT_MS = 90_000;
const pending = new Map();
const diagnostics = {
  test: 'Android WebView map image fallback',
  tileHost: TILE_PREFIX,
  fetchFailures: 0,
  directImageResponses: 0,
  states: [],
  passed: false,
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function targetSignature(target) {
  return [target.id ?? '', target.webSocketDebuggerUrl ?? ''].join('|');
}

async function getTarget(excluded = new Set()) {
  let lastResponse = 'sin respuesta';
  let previousSignature = '';
  let stableSamples = 0;
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      const response = await fetch(DEVTOOLS_URL, {signal: AbortSignal.timeout(5000)});
      const body = await response.text();
      lastResponse = 'HTTP ' + response.status + ': ' + body.slice(0, 1200);
      if (response.ok) {
        const targets = JSON.parse(body).filter(item => item.type === 'page' && item.webSocketDebuggerUrl);
        const target = targets.find(item => !excluded.has(targetSignature(item)));
        if (target) {
          const signature = targetSignature(target);
          if (signature === previousSignature) stableSamples++;
          else {
            previousSignature = signature;
            stableSamples = 1;
          }
          if (stableSamples >= 3) return target;
        } else {
          previousSignature = '';
          stableSamples = 0;
        }
      }
    } catch (error) {
      lastResponse = String(error);
      previousSignature = '';
      stableSamples = 0;
    }
    await sleep(500);
  }
  diagnostics.devtoolsLastResponse = lastResponse;
  throw new Error('No se encontró un target WebView estable de DevTools: ' + lastResponse);
}

function send(method, params = {}, timeoutMs = COMMAND_TIMEOUT_MS) {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    return Promise.reject(new Error('CDP WebSocket is not open'));
  }
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Timeout CDP: ' + method));
    }, timeoutMs);
    pending.set(id, {
      resolve: value => { clearTimeout(timeout); resolve(value); },
      reject: error => { clearTimeout(timeout); reject(error); },
    });
    socket.send(JSON.stringify({id, method, params}));
  });
}

async function evaluate(expression, retryOnDisconnect = true) {
  let response;
  try {
    response = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
  } catch (error) {
    const message = String(error?.message ?? error);
    if (!retryOnDisconnect || !message.includes('CDP')) throw error;
    diagnostics.recoveryErrors ??= [];
    diagnostics.recoveryErrors.push(message);
    diagnostics.reconnects = (diagnostics.reconnects ?? 0) + 1;
    const failedSignature = currentTarget ? targetSignature(currentTarget) : null;
    try { socket?.close(); } catch {}
    if (socket) {
      for (const waiter of pending.values()) waiter.reject(new Error('CDP reconnect'));
      pending.clear();
    }
    socket = null;
    const excluded = new Set(failedSignature ? [failedSignature] : []);
    await connectCdp(excluded);
    response = await send('Runtime.evaluate', {
      expression,
      returnByValue: true,
      awaitPromise: true,
    });
  }
  if (response.exceptionDetails) {
    throw new Error('Error JavaScript en WebView: ' + JSON.stringify(response.exceptionDetails));
  }
  return response.result?.value;
}

async function handlePausedRequest(params) {
  if (!params.request.url.startsWith(TILE_PREFIX)) {
    await send('Fetch.continueRequest', {requestId: params.requestId});
    return;
  }
  if (params.resourceType === 'Image') {
    diagnostics.directImageResponses++;
    await send('Fetch.fulfillRequest', {
      requestId: params.requestId,
      responseCode: 200,
      responseHeaders: [
        {name: 'Content-Type', value: 'image/png'},
        {name: 'Cache-Control', value: 'no-store'},
      ],
      body: TEST_PNG,
    });
  } else {
    diagnostics.fetchFailures++;
    await send('Fetch.failRequest', {
      requestId: params.requestId,
      errorReason: 'Failed',
    });
  }
}

function attachSocketHandlers(webSocket) {
  webSocket.addEventListener('message', event => {
    if (socket !== webSocket) return;
    let message;
    try { message = JSON.parse(event.data); } catch { return; }
    if (message.id !== undefined) {
      const waiter = pending.get(message.id);
      if (!waiter) return;
      pending.delete(message.id);
      if (message.error) waiter.reject(new Error(message.error.message));
      else waiter.resolve(message.result ?? {});
      return;
    }
    if (message.method === 'Inspector.detached') {
      diagnostics.lastInspectorDetach = message.params ?? {};
    }
    if (message.method === 'Fetch.requestPaused') {
      void handlePausedRequest(message.params).catch(error => {
        diagnostics.handlerError = String(error?.stack ?? error);
      });
    }
  });
  webSocket.addEventListener('close', event => {
    if (socket !== webSocket) return;
    diagnostics.lastWebSocketClose = {code: event.code, reason: event.reason};
    for (const waiter of pending.values()) waiter.reject(new Error('CDP WebSocket closed'));
    pending.clear();
  });
}

async function connectCdp(excludedTargets = new Set()) {
  let lastError = 'sin intentos';
  for (let attempt = 1; attempt <= 4; attempt++) {
    let target = null;
    let webSocket = null;
    const attemptStarted = Date.now();
    try {
      target = await getTarget(excludedTargets);
      webSocket = new WebSocket(target.webSocketDebuggerUrl);
      socket = webSocket;
      attachSocketHandlers(webSocket);
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timeout opening CDP WebSocket')), 10_000);
        webSocket.addEventListener('open', () => { clearTimeout(timeout); resolve(); }, {once: true});
        webSocket.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('Unable to open CDP WebSocket')); }, {once: true});
        webSocket.addEventListener('close', () => { clearTimeout(timeout); reject(new Error('CDP WebSocket closed before open')); }, {once: true});
      });
      // /json/list only proves that a target exists. Runtime.enable proves that
      // its renderer still answers after BridgeActivity's possible recreation.
      await send('Runtime.enable');
      if (fetchInterceptionEnabled) {
        await send('Fetch.enable', {
          patterns: [{urlPattern: TILE_PREFIX + '*', requestStage: 'Request'}],
        });
      }
      currentTarget = target;
      diagnostics.webViewUrl = target.url;
      diagnostics.webViewTargetId = target.id ?? null;
      diagnostics.connectionAttempts ??= [];
      diagnostics.connectionAttempts.push({
        attempt,
        targetId: target.id ?? null,
        url: target.url,
        elapsedMs: Date.now() - attemptStarted,
        result: 'ready',
      });
      return;
    } catch (error) {
      lastError = String(error?.stack ?? error);
      diagnostics.connectionAttempts ??= [];
      diagnostics.connectionAttempts.push({
        attempt,
        targetId: target?.id ?? null,
        url: target?.url ?? null,
        elapsedMs: Date.now() - attemptStarted,
        result: 'retry',
        error: String(error?.message ?? error),
      });
      if (target) excludedTargets.add(targetSignature(target));
      try { webSocket?.close(); } catch {}
      if (socket === webSocket) socket = null;
      for (const waiter of pending.values()) waiter.reject(new Error('CDP target replaced'));
      pending.clear();
      await sleep(1500);
    }
  }
  throw new Error('No se pudo establecer Runtime CDP tras 4 intentos: ' + lastError);
}


async function waitForHome() {
  let home = null;
  for (let attempt = 0; attempt < 90; attempt++) {
    const raw = await evaluate(
      "(() => JSON.stringify({" +
      "url: location.href," +
      "title: document.title," +
      "readyState: document.readyState," +
      "actionCount: document.querySelectorAll('button.hub-action').length," +
      "text: (document.body?.innerText ?? '').slice(0, 800)" +
      "}))()"
    );
    home = JSON.parse(raw);
    diagnostics.states.push(home);
    if (home.readyState === 'complete' && home.actionCount >= 3) return home;
    await sleep(500);
  }
  throw new Error('RastroX no presentó el hub principal en el WebView: ' + JSON.stringify(home));
}

async function verifyNativeRendererRecovery() {
  const initialHome = await waitForHome();
  const previousTarget = currentTarget;
  const previousSignature = targetSignature(previousTarget);
  diagnostics.rendererRecovery = {
    attempted: true,
    passed: false,
    previousTargetId: previousTarget.id ?? null,
    previousUrl: previousTarget.url,
    initialActionCount: initialHome.actionCount,
  };

  await send('Page.enable');
  const crashCommand = send('Page.crash', {}, 8_000)
    .then(() => ({result: 'acknowledged'}))
    .catch(error => ({result: 'renderer-disconnected', error: String(error?.message ?? error)}));

  // This deliberately crashes only Chromium's renderer. MainActivity must
  // destroy that WebView, return handled=true, then create a new Bridge/WebView.
  await sleep(1_000);
  const previousSocket = socket;
  try {
    if (previousSocket && previousSocket.readyState === WebSocket.OPEN) previousSocket.close();
  } catch {}
  for (const waiter of pending.values()) waiter.reject(new Error('Renderer crash test: reconnect expected'));
  pending.clear();
  socket = null;

  diagnostics.rendererRecovery.crashCommand = await crashCommand;
  await connectCdp(new Set([previousSignature]));
  if (targetSignature(currentTarget) === previousSignature) {
    throw new Error('El WebView volvió al target anterior; no se recreó la instancia después del crash.');
  }

  const recoveredHome = await waitForHome();
  diagnostics.rendererRecovery = {
    ...diagnostics.rendererRecovery,
    recoveredTargetId: currentTarget.id ?? null,
    recoveredUrl: currentTarget.url,
    recoveredActionCount: recoveredHome.actionCount,
    passed: true,
  };
  console.log('RastroX WebView renderer recovery: PASS', JSON.stringify(diagnostics.rendererRecovery));
  return recoveredHome;
}


async function captureWebViewScreenshot(outputPath) {
  await send('Page.enable');
  const result = await send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
  });
  if (!result.data) throw new Error('Page.captureScreenshot no devolvió datos PNG.');
  const bytes = Buffer.from(result.data, 'base64');
  if (bytes.length < 1000) {
    throw new Error('Captura WebView inesperadamente pequeña (' + bytes.length + ' bytes).');
  }
  await writeFile(outputPath, bytes);
  diagnostics.screenshots ??= {};
  diagnostics.screenshots[outputPath] = {bytes: bytes.length};
  console.log('WebView screenshot captured:', outputPath, bytes.length, 'bytes');
}

async function main() {
  fetchInterceptionEnabled = true;
  await connectCdp();
  await verifyNativeRendererRecovery();

  const home = await waitForHome();
  if (!home || home.actionCount < 3) {
    throw new Error('No apareció el hub principal de RastroX en el WebView: ' + JSON.stringify(home));
  }
  await captureWebViewScreenshot('rastrox-webview-home.png');

  const opened = await evaluate(`(() => {
    const actions = document.querySelectorAll('button.hub-action');
    if (actions.length < 2) return false;
    actions[1].click();
    return true;
  })()`);
  if (!opened) throw new Error('No se pudo abrir Explorar lugares desde el hub.');

  let finalState = null;
  for (let attempt = 0; attempt < 100; attempt++) {
    finalState = JSON.parse(await evaluate(`(() => {
      const tiles = Array.from(document.querySelectorAll('img.leaflet-tile'));
      return JSON.stringify({
        url: location.href,
        mapVisible: !!document.querySelector('.leaflet-container'),
        tileCount: tiles.length,
        loadedTileCount: tiles.filter(tile => tile.complete && tile.naturalWidth > 0).length,
        brokenTileCount: tiles.filter(tile => tile.complete && tile.naturalWidth === 0).length,
        bodyText: (document.body?.innerText ?? '').slice(0, 500)
      });
    })()`));
    diagnostics.states.push(finalState);
    if (finalState.url.includes('rastrox-destinations') &&
        finalState.mapVisible &&
        finalState.loadedTileCount > 0 &&
        diagnostics.fetchFailures > 0 &&
        diagnostics.directImageResponses > 0) break;
    await sleep(500);
  }
  diagnostics.finalState = finalState;
  diagnostics.passed = !!finalState &&
    finalState.url.includes('rastrox-destinations') &&
    finalState.mapVisible &&
    finalState.loadedTileCount > 0 &&
    diagnostics.fetchFailures > 0 &&
    diagnostics.directImageResponses > 0;
  if (diagnostics.passed) {
    await captureWebViewScreenshot('rastrox-webview-map.png');
  }
  await send('Fetch.disable');
  await writeFile('rastrox-emulator-map-smoke.json', JSON.stringify(diagnostics, null, 2));
  if (!diagnostics.passed) {
    throw new Error('No se verificó el fallback de imagen del mapa en Android WebView: ' + JSON.stringify({
      finalState,
      fetchFailures: diagnostics.fetchFailures,
      directImageResponses: diagnostics.directImageResponses,
    }));
  }
  console.log('RastroX WebView map fallback: PASS', JSON.stringify({
    tileCount: finalState.tileCount,
    loadedTileCount: finalState.loadedTileCount,
    fetchFailures: diagnostics.fetchFailures,
    directImageResponses: diagnostics.directImageResponses,
  }));
  socket.close();
}

main().catch(async error => {
  diagnostics.error = String(error?.stack ?? error);
  try { await writeFile('rastrox-emulator-map-smoke.json', JSON.stringify(diagnostics, null, 2)); } catch {}
  console.error(error);
  try { await socket?.close(); } catch {}
  process.exitCode = 1;
});
