#!/usr/bin/env bash
set -euo pipefail

APK="upstream/trailence-front/android/app/build/outputs/apk/debug/app-debug.apk"
test -s "$APK"
echo "APK preparada:"
ls -lh "$APK"
sha256sum "$APK"

# Keep the APK push separate from Package Manager; direct streaming is
# unreliable for this 115 MB debug package on a software-emulated API 36 AVD.
adb wait-for-device
adb shell getprop sys.boot_completed | grep -qx "1"
adb shell df -h /data
adb shell free -h
adb install --no-streaming "$APK"
adb shell am start -W -n org.rastrox.app/org.trailence.MainActivity
for attempt in $(seq 1 30); do
  if adb shell pidof org.rastrox.app >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
adb shell pidof org.rastrox.app
adb shell dumpsys activity activities | grep -F "org.trailence.MainActivity"
sleep 10
if adb logcat -d -v brief | grep -A 8 "FATAL EXCEPTION" | grep -q "org.rastrox.app"; then
  echo "RastroX crashed during Android emulator startup."
  exit 1
fi
adb exec-out screencap -p > rastrox-emulator-startup.png

APP_PID=$(adb shell pidof org.rastrox.app | tr -d '\r')
WEBVIEW_SOCKET="webview_devtools_remote_${APP_PID}"
for attempt in $(seq 1 30); do
  if adb shell cat /proc/net/unix | grep -F "${WEBVIEW_SOCKET}" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done
adb shell cat /proc/net/unix | grep -F "${WEBVIEW_SOCKET}"
adb forward tcp:9222 "localabstract:${WEBVIEW_SOCKET}"
node scripts/android-webview-map-smoke.mjs
adb exec-out screencap -p > rastrox-emulator-map.png
if adb logcat -d -v brief | grep -A 8 "FATAL EXCEPTION" | grep -q "org.rastrox.app"; then
  echo "RastroX crashed during Android WebView/map smoke test."
  exit 1
fi
adb logcat -d -v threadtime > rastrox-emulator-logcat.txt
test -s rastrox-emulator-startup.png
test -s rastrox-emulator-map.png
test -s rastrox-emulator-map-smoke.json
