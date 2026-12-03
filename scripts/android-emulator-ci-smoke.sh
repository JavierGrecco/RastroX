#!/usr/bin/env bash
set -Eeuo pipefail

APK="upstream/trailence-front/android/app/build/outputs/apk/debug/app-debug.apk"
FAILURE_REPORT="rastrox-emulator-failure.txt"

RENDERER_MONITOR_LOG="rastrox-emulator-renderer-events.txt"
RENDERER_MONITOR_PID=""

stop_renderer_monitor() {
  if [[ -n "${RENDERER_MONITOR_PID:-}" ]]; then
    kill "$RENDERER_MONITOR_PID" 2>/dev/null || true
    wait "$RENDERER_MONITOR_PID" 2>/dev/null || true
    RENDERER_MONITOR_PID=""
  fi
}

on_error() {
  local status="$?"
  trap - ERR
  stop_renderer_monitor
  {
    echo "RastroX Android emulator smoke failed (exit $status)."
    echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
    echo "APK: $APK"
    if [[ -s "$APK" ]]; then sha256sum "$APK"; fi
    if [[ -s "$RENDERER_MONITOR_LOG" ]]; then
      echo "WebView renderer events:"
      tail -n 80 "$RENDERER_MONITOR_LOG"
    fi
  } > "$FAILURE_REPORT"
  adb logcat -d -v threadtime > rastrox-emulator-logcat.txt 2>&1 || true
  adb shell dumpsys meminfo org.rastrox.app >> "$FAILURE_REPORT" 2>&1 || true
  adb shell dumpsys package org.rastrox.app 2>/dev/null | grep -E 'pkgFlags=|flags=' >> "$FAILURE_REPORT" || true
  adb shell dumpsys window windows 2>/dev/null | grep -E 'mCurrentFocus|mFocusedApp' >> "$FAILURE_REPORT" || true
  adb shell pidof org.rastrox.app >> "$FAILURE_REPORT" 2>&1 || true
  adb shell df -h /data >> "$FAILURE_REPORT" 2>&1 || true
  adb shell free -h >> "$FAILURE_REPORT" 2>&1 || true
  cat "$FAILURE_REPORT"
  exit "$status"
}
on_exit() {
  local status="$?"
  stop_renderer_monitor
  if [[ "$status" -ne 0 && ! -s "$FAILURE_REPORT" ]]; then
    echo "RastroX Android emulator smoke exited explicitly (exit $status)." > "$FAILURE_REPORT"
    echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)" >> "$FAILURE_REPORT"
    echo "APP_PID: ${APP_PID:-not-started}" >> "$FAILURE_REPORT"
    adb logcat -d -v threadtime > rastrox-emulator-logcat.txt 2>&1 || true
    adb shell pidof org.rastrox.app >> "$FAILURE_REPORT" 2>&1 || true
    adb shell dumpsys package org.rastrox.app 2>/dev/null | grep -E 'pkgFlags=|flags=' >> "$FAILURE_REPORT" || true
    adb shell dumpsys meminfo org.rastrox.app >> "$FAILURE_REPORT" 2>&1 || true
    adb shell df -h /data >> "$FAILURE_REPORT" 2>&1 || true
    adb shell free -h >> "$FAILURE_REPORT" 2>&1 || true
    cat "$FAILURE_REPORT"
  fi
}
trap on_error ERR
trap on_exit EXIT

wake_emulator_display() {
  adb shell input keyevent KEYCODE_WAKEUP >/dev/null 2>&1 || true
  sleep 2
}

capture_screen() {
  local remote_path="$1"
  local local_path="$2"
  echo "Capturing Android screen to $local_path"
  timeout 120s adb shell screencap -p "$remote_path"
  timeout 60s adb pull "$remote_path" "$local_path"
  test -s "$local_path"
}

test -s "$APK"
echo "APK preparada:"
ls -lh "$APK"
sha256sum "$APK"

# Separate APK push from Package Manager; streaming was unreliable for this
# 115 MB debug package on a software-emulated AVD.
adb wait-for-device
adb shell getprop sys.boot_completed | grep -qx "1"
# The runner sends MENU to unlock; under TCG this can leave AOSP FallbackHome in ANR.
# FallbackHome is only a boot placeholder and is not part of the RastroX test.
adb shell am force-stop com.android.settings || true
adb shell df -h /data
adb shell free -h

# The native shell loads https://trailence.org, so keep network access enabled.
# Only disable Bluetooth to avoid unnecessary radio work in the TCG guest.
adb shell settings put global airplane_mode_on 0 || true
adb shell am broadcast -a android.intent.action.AIRPLANE_MODE --ez state false >/dev/null 2>&1 || true
adb shell svc wifi enable || true
adb shell svc bluetooth disable || true
echo "AVD profile: network enabled, Wi-Fi on, Bluetooth off"
sleep 5

echo "Installing APK without streaming."
adb install --no-streaming "$APK"
echo "APK installation: PASS"
PACKAGE_FLAGS="$(adb shell dumpsys package org.rastrox.app | grep -E "pkgFlags=|flags=" | head -n 2 || true)"
echo "RastroX package flags: ${PACKAGE_FLAGS:-not reported}"
echo "Verifying debug access through run-as."
adb shell run-as org.rastrox.app id

# Do not use am start -W: slow emulated guests can report a false launch timeout
# even when the activity has actually been launched and resumed.
echo "Launching RastroX without blocking on ActivityManager's wait result."
adb shell am start -n org.rastrox.app/org.trailence.MainActivity

# Observe native WebView renderer exits independently of the long-lived app PID.
adb logcat -v brief -s Capacitor:E > "$RENDERER_MONITOR_LOG" 2>&1 &
RENDERER_MONITOR_PID=$!

get_app_main_pid() {
  local pids
  pids="$(adb shell pidof org.rastrox.app 2>/dev/null | tr -d '\r' || true)"
  awk '{print $1}' <<< "$pids"
}

APP_PID=""
for attempt in $(seq 1 90); do
  APP_PID="$(get_app_main_pid)"
  if [[ -n "$APP_PID" ]]; then break; fi
  sleep 1
done
if [[ -z "$APP_PID" ]]; then
  echo "RastroX application process did not start."
  exit 1
fi
echo "RastroX process: $APP_PID"
adb shell dumpsys activity activities | grep -F "org.trailence.MainActivity"
sleep 15

if adb logcat -d -v brief | grep -A 8 "FATAL EXCEPTION" | grep -q "org.rastrox.app"; then
  echo "RastroX crashed during Android emulator startup."
  exit 1
fi

WINDOW_FOCUS="$(adb shell dumpsys window windows | grep -E 'mCurrentFocus|mFocusedApp' | head -n 4 || true)"
echo "Android focused window: ${WINDOW_FOCUS:-not reported}"
if grep -Eqi 'Application Not Responding|ANR in system' <<< "$WINDOW_FOCUS"; then
  echo "Android system is not responding after RastroX launch."
  exit 1
fi

app_is_alive() {
  local current_pid
  current_pid="$(get_app_main_pid)"
  [[ -n "$current_pid" && "$current_pid" == "$APP_PID" ]]
}

# Chromium may restart its renderer while initializing. Track package PID and re-forward.
# Fail quickly on a dead app or a repeated native renderer crash instead of polling indefinitely.
WEBVIEW_SOCKET="webview_devtools_remote_${APP_PID}"
FORWARDED_PID=""
DEVTOOLS_READY=false
DEVTOOLS_MAX_ATTEMPTS=90
MISSING_APP_PID_COUNT=0
for attempt in $(seq 1 "$DEVTOOLS_MAX_ATTEMPTS"); do
  RENDERER_CRASH_COUNT="$(grep -cF 'RastroX WebView renderer exited: didCrash=true' "$RENDERER_MONITOR_LOG" 2>/dev/null || true)"
  if [[ "$RENDERER_CRASH_COUNT" -ge 2 ]]; then
    echo "WebView renderer crashed repeatedly before DevTools became ready ($RENDERER_CRASH_COUNT crashes)."
    tail -n 80 "$RENDERER_MONITOR_LOG" || true
    exit 1
  fi
  CURRENT_PID="$(get_app_main_pid)"
  if [[ -z "$CURRENT_PID" ]]; then
    MISSING_APP_PID_COUNT=$((MISSING_APP_PID_COUNT + 1))
    if [[ "$MISSING_APP_PID_COUNT" -ge 3 ]]; then
      echo "RastroX main process exited while waiting for WebView DevTools (last PID: $APP_PID)."
      adb logcat -d -v brief | grep -E 'Fatal signal|SIGTRAP|FATAL EXCEPTION|org\.rastrox\.app' | tail -n 60 || true
      exit 1
    fi
    sleep 2
    continue
  fi
  MISSING_APP_PID_COUNT=0
  if [[ "$CURRENT_PID" != "$APP_PID" ]]; then
    echo "RastroX process changed during WebView startup: $APP_PID -> $CURRENT_PID"
    APP_PID="$CURRENT_PID"
    WEBVIEW_SOCKET="webview_devtools_remote_${APP_PID}"
    FORWARDED_PID=""
  fi
  if adb shell cat /proc/net/unix 2>/dev/null | grep -F "$WEBVIEW_SOCKET" >/dev/null 2>&1; then
    if [[ "$FORWARDED_PID" != "$APP_PID" ]]; then
      adb forward --remove tcp:9222 >/dev/null 2>&1 || true
      if adb forward tcp:9222 "localabstract:$WEBVIEW_SOCKET"; then FORWARDED_PID="$APP_PID"; fi
    fi
    if [[ "$FORWARDED_PID" == "$APP_PID" ]] && node --input-type=module -e '
      fetch("http://127.0.0.1:9222/json/list")
        .then(r => r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status)))
        .then(items => process.exit(Array.isArray(items) && items.some(x => x.type === "page" && x.webSocketDebuggerUrl) ? 0 : 1))
        .catch(() => process.exit(1));
    ' >/dev/null 2>&1; then DEVTOOLS_READY=true; break; fi
  fi
  sleep 2
done

if [[ "$DEVTOOLS_READY" != true ]]; then
  echo "Chrome DevTools page target did not become available for the current RastroX PID ($APP_PID)."
  exit 1
fi
echo "WebView DevTools ready for PID $APP_PID via $WEBVIEW_SOCKET"
# Wake the full UI image before capturing the rendered home screen.
wake_emulator_display
capture_screen "/data/local/tmp/rastrox-emulator-startup.png" "rastrox-emulator-startup.png"

echo "Running deterministic WebView map fallback test."
node scripts/android-webview-map-smoke.mjs
if ! app_is_alive; then echo "RastroX exited during WebView map test."; exit 1; fi
wake_emulator_display
capture_screen "/data/local/tmp/rastrox-emulator-map.png" "rastrox-emulator-map.png"
python3 scripts/validate_emulator_screenshot.py rastrox-emulator-startup.png
python3 scripts/validate_emulator_screenshot.py rastrox-emulator-map.png

if adb logcat -d -v brief | grep -A 8 "FATAL EXCEPTION" | grep -q "org.rastrox.app"; then
  echo "RastroX crashed during Android WebView/map smoke test."
  exit 1
fi

stop_renderer_monitor
adb logcat -d -v threadtime > rastrox-emulator-logcat.txt
test -s rastrox-emulator-startup.png
test -s rastrox-emulator-map.png
test -s rastrox-emulator-map-smoke.json
echo "RastroX Android emulator smoke: PASS"
