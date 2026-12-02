#!/usr/bin/env bash
set -Eeuo pipefail

APK="upstream/trailence-front/android/app/build/outputs/apk/debug/app-debug.apk"
FAILURE_REPORT="rastrox-emulator-failure.txt"

on_error() {
  local status="$?"
  trap - ERR
  {
    echo "RastroX Android emulator smoke failed (exit $status)."
    echo "UTC: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
    echo "APK: $APK"
    if [[ -s "$APK" ]]; then sha256sum "$APK"; fi
  } > "$FAILURE_REPORT"
  adb logcat -d -v threadtime > rastrox-emulator-logcat.txt 2>&1 || true
  adb shell dumpsys meminfo org.rastrox.app >> "$FAILURE_REPORT" 2>&1 || true
  adb shell df -h /data >> "$FAILURE_REPORT" 2>&1 || true
  adb shell free -h >> "$FAILURE_REPORT" 2>&1 || true
  cat "$FAILURE_REPORT"
  exit "$status"
}
trap on_error ERR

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
# 115 MB debug package on a software-emulated API 36 AVD.
adb wait-for-device
adb shell getprop sys.boot_completed | grep -qx "1"
adb shell df -h /data
adb shell free -h
echo "Installing APK without streaming."
adb install --no-streaming "$APK"
echo "APK installation: PASS"

# Do not use am start -W: under TCG Android can report a 37-second timeout
# despite the activity having been successfully launched and resumed.
echo "Launching RastroX without blocking on ActivityManager's wait result."
adb shell am start -n org.rastrox.app/org.trailence.MainActivity

APP_PID=""
for attempt in $(seq 1 90); do
  APP_PID="$(adb shell pidof org.rastrox.app 2>/dev/null | tr -d '\r' || true)"
  if [[ -n "$APP_PID" ]]; then break; fi
  sleep 1
done
if [[ -z "$APP_PID" ]]; then
  echo "RastroX application process did not start."
  exit 1
fi
echo "RastroX process: $APP_PID"
adb shell dumpsys activity activities | grep -F "org.trailence.MainActivity"
sleep 5

if adb logcat -d -v brief | grep -A 8 "FATAL EXCEPTION" | grep -q "org.rastrox.app"; then
  echo "RastroX crashed during Android emulator startup."
  exit 1
fi
# Store captures in app-private device storage; /sdcard depends on the emulated FUSE/media service.
capture_screen "/data/local/tmp/rastrox-emulator-startup.png" "rastrox-emulator-startup.png"

WEBVIEW_SOCKET="webview_devtools_remote_${APP_PID}"
echo "Waiting for WebView DevTools socket: $WEBVIEW_SOCKET"
SOCKET_FOUND=false
for attempt in $(seq 1 90); do
  if adb shell cat /proc/net/unix 2>/dev/null | grep -F "$WEBVIEW_SOCKET" >/dev/null 2>&1; then
    SOCKET_FOUND=true
    break
  fi
  sleep 2
done
if [[ "$SOCKET_FOUND" != true ]]; then
  echo "WebView DevTools socket did not appear."
  exit 1
fi
adb shell cat /proc/net/unix | grep -F "$WEBVIEW_SOCKET"
adb forward tcp:9222 "localabstract:$WEBVIEW_SOCKET"

echo "Running deterministic WebView map fallback test."
node scripts/android-webview-map-smoke.mjs
capture_screen "/data/local/tmp/rastrox-emulator-map.png" "rastrox-emulator-map.png"

if adb logcat -d -v brief | grep -A 8 "FATAL EXCEPTION" | grep -q "org.rastrox.app"; then
  echo "RastroX crashed during Android WebView/map smoke test."
  exit 1
fi

adb logcat -d -v threadtime > rastrox-emulator-logcat.txt
test -s rastrox-emulator-startup.png
test -s rastrox-emulator-map.png
test -s rastrox-emulator-map-smoke.json
echo "RastroX Android emulator smoke: PASS"
