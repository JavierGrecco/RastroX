import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CUSTOMIZER = ROOT / "scripts/apply_tts_customizations.py"


class AndroidLaunchSecurityBaselineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.source = CUSTOMIZER.read_text(encoding="utf-8")
        start = cls.source.index("def install_android_security_baseline() -> None:")
        end = cls.source.index("\ndef install_android_plugin() -> None:", start)
        cls.baseline = cls.source[start:end]

    def test_location_is_foreground_only_and_user_initiated(self) -> None:
        self.assertIn('android:foregroundServiceType="location"', self.baseline)
        self.assertIn('android:exported="false"', self.baseline)
        self.assertIn('ACCESS_BACKGROUND_LOCATION', self.baseline)
        self.assertIn('        "",', self.baseline)

    def test_no_unrelated_package_install_permission(self) -> None:
        self.assertIn('REQUEST_INSTALL_PACKAGES', self.baseline)
        self.assertIn('        "",', self.baseline)

    def test_webview_debugging_is_limited_to_debug_builds(self) -> None:
        self.assertIn("WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);", self.baseline)
        self.assertNotIn("WebView.setWebContentsDebuggingEnabled(true)", self.baseline)

    def test_cleartext_http_is_denied_globally(self) -> None:
        self.assertIn('<base-config cleartextTrafficPermitted="false" />', self.baseline)

    def test_android_backup_is_explicitly_disabled_for_local_gps_data(self) -> None:
        self.assertIn('android:allowBackup="false"', self.baseline)


if __name__ == "__main__":
    unittest.main()
