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

async function getTarget() {
  let lastResponse = 'sin respuesta';
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      const response = await fetch(DEVTOOLS_URL);
      const body = await response.text();
      lastResponse = 'HTTP ' + response.status + ': ' + body.slice(0, 1200);
      if (response.ok) {
        const targets = JSON.parse(body);
        const target = targets.find(item => item.type === 'page' && item.webSocketDebuggerUrl);
        if (target) return target;
      }
    } catch (error) { lastResponse = String(error); }
    await sleep(500);
  }
  diagnostics.devtoolsLastResponse = lastResponse;
  throw new Error('No se encontró el target de Chrome DevTools del WebView de RastroX: ' + lastResponse);
}

function send(method, params = {}) {
  const id = ++nextId;
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      pending.delete(id);
      reject(new Error('Timeout CDP: ' + method));
    }, 15000);
    pending.set(id, {
      resolve: value => { clearTimeout(timeout); resolve(value); },
      reject: error => { clearTimeout(timeout); reject(error); },
    });
    socket.send(JSON.stringify({id, method, params}));
  });
}

async function evaluate(expression) {
  const response = await send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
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

async function main() {
  const target = await getTarget();
  diagnostics.webViewUrl = target.url;
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, {once: true});
    socket.addEventListener('error', reject, {once: true});
  });
  socket.addEventListener('message', event => {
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
    if (message.method === 'Fetch.requestPaused') {
      void handlePausedRequest(message.params).catch(error => {
        diagnostics.handlerError = String(error?.stack ?? error);
      });
    }
  });

  await send('Runtime.enable');
  await send('Fetch.enable', {
    patterns: [{urlPattern: TILE_PREFIX + '*', requestStage: 'Request'}],
  });

  let home = null;
  for (let attempt = 0; attempt < 90; attempt++) {
    home = JSON.parse(await evaluate(`(() => JSON.stringify({
      url: location.href,
      title: document.title,
      actionCount: document.querySelectorAll('button.hub-action').length,
      text: (document.body?.innerText ?? '').slice(0, 800)
    }))()`));
    diagnostics.states.push(home);
    if (home.actionCount >= 3) break;
    await sleep(500);
  }
  if (!home || home.actionCount < 3) {
    throw new Error('No apareció el hub principal de RastroX en el WebView: ' + JSON.stringify(home));
  }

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
