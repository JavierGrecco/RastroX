import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / ".github/workflows/android-ci.yml"


class AndroidEmulatorWorkflowTests(unittest.TestCase):
    def test_linux_emulator_enables_kvm_instead_of_software_cpu_emulation(self) -> None:
        source = WORKFLOW.read_text(encoding="utf-8")
        self.assertNotIn("ANDROID_I_WANT_MY_TCG", source)
        self.assertIn("runs-on: ubuntu-24.04", source)
        self.assertIn("      - name: Enable KVM group permissions", source)
        kvm_step = source.split(
            "      - name: Enable KVM group permissions", 1
        )[1].split("      - name:", 1)[0]
        self.assertIn("grep -qw vmx /proc/cpuinfo", kvm_step)
        self.assertIn("sudo modprobe kvm_intel", kvm_step)
        self.assertIn("grep -qw svm /proc/cpuinfo", kvm_step)
        self.assertIn("sudo modprobe kvm_amd", kvm_step)
        self.assertIn("sudo udevadm control --reload-rules", kvm_step)
        self.assertIn("sudo udevadm trigger --name-match=kvm", kvm_step)
        self.assertIn("/sys/class/misc/kvm/dev", kvm_step)
        self.assertIn("sudo mknod /dev/kvm", kvm_step)
        self.assertIn("test -r /dev/kvm", kvm_step)
        self.assertIn("test -r /dev/kvm", kvm_step)
        self.assertIn("test -w /dev/kvm", kvm_step)
        step = source.split(
            "      - name: Install and launch APK on Android emulator", 1
        )[1].split("      - name:", 1)[0]
        self.assertEqual(step.count("        with:"), 1)
        self.assertLess(source.index("      - name: Enable KVM group permissions"), source.index("      - name: Install and launch APK on Android emulator"))
        self.assertIn("emulator-boot-timeout: 600", source)
        self.assertIn("api-level: 35", source)
        self.assertIn("target: google_apis", source)
        self.assertNotIn("target: aosp_atd", source)
        self.assertIn("cores: 4", source)
        self.assertIn('sdkmanager "platforms;android-36" "build-tools;36.0.0"', source)
        self.assertIn("-gpu swiftshader", source)
        self.assertIn("-no-snapshot -no-snapshot-save", source)
        self.assertIn("-skin 480x800", source)
        self.assertIn("reactivecircus/android-emulator-runner@v2", source)
        smoke = ROOT / "scripts/android-emulator-ci-smoke.sh"
        self.assertTrue(smoke.is_file())
        smoke_source = smoke.read_text(encoding="utf-8")
        self.assertIn('APK="upstream/trailence-front/android/app/build/outputs/apk/debug/app-debug.apk"', smoke_source)
        self.assertIn('adb install --no-streaming "$APK"', smoke_source)
        self.assertIn("adb shell run-as org.rastrox.app id", smoke_source)
        self.assertIn("Android focused window:", smoke_source)
        self.assertIn("am force-stop com.android.settings", smoke_source)
        self.assertIn("settings put global airplane_mode_on 0", smoke_source)
        self.assertIn("svc bluetooth disable", smoke_source)
        self.assertIn("svc wifi enable", smoke_source)
        self.assertIn("AVD profile: network enabled, Wi-Fi on, Bluetooth off", smoke_source)
        self.assertNotIn("svc wifi disable", smoke_source)
        self.assertNotIn(r"\nadb shell df -h /data", smoke_source)
        self.assertIn("app_is_alive", smoke_source)
        self.assertIn("get_app_main_pid", smoke_source)
        self.assertLess(
            smoke_source.index("get_app_main_pid()"),
            smoke_source.index('APP_PID="$(get_app_main_pid)"'),
        )
        self.assertIn("awk '{print $1}'", smoke_source)
        self.assertNotIn('APP_PID="$(adb shell pidof org.rastrox.app', smoke_source)
        self.assertIn("trap on_exit EXIT", smoke_source)
        self.assertIn("WebView DevTools ready for PID", smoke_source)
        self.assertIn("process changed during WebView startup", smoke_source)
        self.assertIn("DEVTOOLS_MAX_ATTEMPTS=90", smoke_source)
        self.assertIn('MISSING_APP_PID_COUNT=$((MISSING_APP_PID_COUNT + 1))', smoke_source)
        self.assertIn('if [[ "$MISSING_APP_PID_COUNT" -ge 3 ]]; then', smoke_source)
        self.assertIn("main process exited while waiting for WebView DevTools", smoke_source)
        self.assertIn('RastroX WebView renderer exited: didCrash=true', smoke_source)
        self.assertIn('RENDERER_CRASH_COUNT" -ge 2', smoke_source)
        self.assertIn('adb logcat -v brief -s Capacitor:E', smoke_source)
        self.assertIn('RENDERER_MONITOR_LOG="rastrox-emulator-renderer-events.txt"', smoke_source)
        self.assertIn('current_pid" == "$APP_PID"', smoke_source)
        self.assertIn('WEBVIEW_SOCKET="webview_devtools_remote_${APP_PID}"', smoke_source)
        self.assertIn("-memory 4096", source)
        self.assertIn('APP_PID="$(get_app_main_pid)"', smoke_source)
        self.assertIn('adb install --no-streaming "$APK"', smoke_source)
        self.assertIn('adb shell am start -n org.rastrox.app/org.trailence.MainActivity', smoke_source)
        self.assertIn("wake_emulator_display() {", smoke_source)
        self.assertIn("adb shell input keyevent KEYCODE_WAKEUP", smoke_source)
        self.assertLess(
            smoke_source.index("wake_emulator_display", smoke_source.index("WebView DevTools ready")),
            smoke_source.index('capture_screen "/data/local/tmp/rastrox-emulator-startup.png"'),
        )
        self.assertNotIn('adb shell am start -W', smoke_source)
        self.assertIn('timeout 120s adb shell screencap -p', smoke_source)
        self.assertIn('/data/local/tmp/rastrox-emulator-startup.png', smoke_source)
        self.assertIn('/data/local/tmp/rastrox-emulator-map.png', smoke_source)
        self.assertNotIn('/sdcard/rastrox-emulator-', smoke_source)
        self.assertIn('trap on_error ERR', smoke_source)
        self.assertIn("node scripts/android-webview-map-smoke.mjs", smoke_source)
        self.assertIn("validate_emulator_screenshot.py rastrox-emulator-startup.png", smoke_source)
        self.assertIn("validate_emulator_screenshot.py rastrox-emulator-map.png", smoke_source)
        self.assertLess(
            smoke_source.index("WebView DevTools ready for PID"),
            smoke_source.index('capture_screen "/data/local/tmp/rastrox-emulator-startup.png"'),
        )
        self.assertLess(
            smoke_source.index("node scripts/android-webview-map-smoke.mjs"),
            smoke_source.index('capture_screen "/data/local/tmp/rastrox-emulator-map.png"'),
        )
        self.assertLess(
            smoke_source.index('capture_screen "/data/local/tmp/rastrox-emulator-map.png"'),
            smoke_source.index("validate_emulator_screenshot.py rastrox-emulator-startup.png"),
        )
        self.assertLess(
            smoke_source.index("validate_emulator-screenshot.py") if "validate_emulator-screenshot.py" in smoke_source else smoke_source.index("validate_emulator_screenshot.py rastrox-emulator-startup.png"),
            smoke_source.index("validate_emulator_screenshot.py rastrox-emulator-map.png"),
        )
        self.assertIn("      - name: Start virtual display for Android emulator", source)
        self.assertIn("Xvfb :99 -screen 0 800x1280x24", source)
        self.assertIn('"emulator"', source)
        self.assertIn("sudo apt-get install -y xvfb libpulse0", source)
        self.assertIn('QEMU_BIN="$ANDROID_HOME/emulator/qemu/linux-x86_64/qemu-system-x86_64"', source)
        self.assertIn('ldd "$QEMU_BIN"', source)
        self.assertIn('LD_LIBRARY_PATH="$ANDROID_HOME/emulator/lib64:$ANDROID_HOME/emulator/lib64/qt/lib"', source)
        self.assertIn("unresolved shared libraries", source)
        self.assertIn('echo "DISPLAY=:99" >> "$GITHUB_ENV"', source)
        emulator_step = source.split(
            "      - name: Install and launch APK on Android emulator", 1
        )[1].split("      - name:", 1)[0]
        self.assertNotIn("-no-window", emulator_step)
        self.assertIn("-gpu swiftshader", emulator_step)
        self.assertNotIn("rastrox-webview-home.png", source)
        self.assertNotIn("rastrox-webview-map.png", source)
        self.assertTrue((ROOT / "scripts/validate_emulator_screenshot.py").is_file())
        self.assertIn("if: always()", source)
        self.assertIn("rastrox-emulator-failure.txt", source)
        self.assertIn("if-no-files-found: warn", source)
        self.assertEqual(step.count("script: bash scripts/android-emulator-ci-smoke.sh"), 1)
        self.assertIn("branches: [main]", source)



    def test_webview_smoke_recovers_when_bridge_activity_recreates_without_pid_change(self) -> None:
        smoke_test = (ROOT / "scripts/android-webview-map-smoke.mjs").read_text(encoding="utf-8")
        self.assertIn("TARGET_STABLE_SAMPLES", smoke_test) if "TARGET_STABLE_SAMPLES" in smoke_test else self.assertIn("stableSamples >= 3", smoke_test)
        self.assertIn("targetSignature", smoke_test)
        self.assertIn("connectCdp", smoke_test)
        self.assertIn("attempt <= 4", smoke_test)
        self.assertIn("COMMAND_TIMEOUT_MS = 90_000", smoke_test)
        self.assertIn("Inspector.detached", smoke_test)
        self.assertIn("diagnostics.connectionAttempts", smoke_test)
        self.assertIn("diagnostics.reconnects", smoke_test)
        self.assertIn("fetchInterceptionEnabled", smoke_test)
        self.assertIn("retryOnDisconnect", smoke_test)
        self.assertIn("Page.crash", smoke_test)
        self.assertNotIn("Page.captureScreenshot", smoke_test)
        self.assertIn("verifyNativeRendererRecovery", smoke_test)
        self.assertIn("recoveredTargetId", smoke_test)
        self.assertIn("rendererRecovery", smoke_test)
        self.assertIn("button.home-task-card", smoke_test)
        self.assertNotIn("button.hub-action", smoke_test)
        home = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox/rastrox.page.html"
        home_source = home.read_text(encoding="utf-8")
        self.assertIn('class="home-task-card', home_source)
        self.assertIn("(click)=\\"go('/rastrox-destinations')\\"".replace("\\\\", "\\"), home_source)
        self.assertGreaterEqual(home_source.count('class="home-task-card'), 3)
        self.assertIn("attempt <= 4", smoke_test)

if __name__ == "__main__":
    unittest.main()
