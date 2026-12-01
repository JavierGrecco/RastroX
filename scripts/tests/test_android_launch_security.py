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
        self.assertIn('ACCESS_BACKGROUND_LOCATION" />\\n', self.baseline)
        self.assertIn('        "",', self.baseline)

    def test_no_unrelated_package_install_permission(self) -> None:
        self.assertIn('REQUEST_INSTALL_PACKAGES', self.baseline)
        self.assertIn('REQUEST_INSTALL_PACKAGES" />\\n', self.baseline)
        self.assertIn('        "",', self.baseline)

    def test_webview_debugging_is_limited_to_debug_builds(self) -> None:
        self.assertIn("ApplicationInfo.FLAG_DEBUGGABLE", self.baseline)
        self.assertIn("WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags", self.baseline)

    def test_cleartext_http_is_denied_globally(self) -> None:
        self.assertIn('<base-config cleartextTrafficPermitted="false" />', self.baseline)

    def test_android_backup_is_explicitly_disabled_for_local_gps_data(self) -> None:
        self.assertIn('android:allowBackup="false"', self.baseline)
        self.assertIn('android/environments/{flavor}/app.gradle', self.baseline)
        self.assertIn('for flavor in ("fdroid", "playstore", "appgallery")', self.baseline)
        self.assertIn("appId = 'org.rastrox.app'", self.baseline)
        self.assertIn("app_name", self.baseline)
        self.assertIn("RastroX", self.baseline)

    def test_native_receiver_is_not_exported_when_present(self) -> None:
        self.assertIn("receiver_before =", self.baseline)
        self.assertIn("if receiver_before in manifest_text:", self.baseline)
        self.assertIn('android:exported="false"', self.baseline)

    def test_tts_preferences_and_theme_import_are_guarded_against_duplicate_injection(self) -> None:
        self.assertIn("Preferences TTS customization must appear exactly once", (ROOT / "scripts/validate_android_launch_baseline.py").read_text(encoding="utf-8"))
        self.assertIn("RastroX theme stylesheet must be imported exactly once", (ROOT / "scripts/validate_android_launch_baseline.py").read_text(encoding="utf-8"))
        self.assertIn("active_positions", self.source)

    def test_privacy_notice_is_localized_and_missing_translations_fall_back(self) -> None:
        self.assertIn("def install_rastrox_privacy_notice()", self.source)
        self.assertIn("RASTROX_PILOT_PRIVACY_NOTICE", self.source)
        self.assertIn("catchError", self.source)
        self.assertIn("privacy-policy.3.en.html", self.source)
        for locale in ('"de"', '"fr"', '"it"', '"pt"'):
            self.assertIn(locale, self.source)
        for required in ("OpenAI", "OpenRouteService", "Hugging Face", "ACCESS_BACKGROUND_LOCATION", "Android Keystore"):
            self.assertIn(required, self.source)


if __name__ == "__main__":
    unittest.main()
