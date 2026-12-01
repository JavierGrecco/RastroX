import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))

from rastrox_android_network import ensure_optional_native_networking


class AndroidNetworkPolicyTests(unittest.TestCase):
    def test_replaces_f_droid_internet_removal_overlay(self):
        manifest = """<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">
    <!-- Permissions -->
    <uses-permission android:name="android.permission.INTERNET" tools:node="remove" />
    <application android:label="RastroX"></application>
</manifest>
"""
        updated = ensure_optional_native_networking(manifest)
        self.assertNotIn('tools:node="remove"', updated)
        self.assertEqual(updated.count('android.permission.INTERNET'), 1)
        self.assertIn('<uses-permission android:name="android.permission.INTERNET" />', updated)

    def test_existing_permission_is_kept_without_duplicate(self):
        manifest = """<manifest>
    <!-- Permissions -->
    <uses-permission android:name="android.permission.INTERNET" />
    <application />
</manifest>
"""
        updated = ensure_optional_native_networking(manifest)
        self.assertEqual(updated.count('android.permission.INTERNET'), 1)

    def test_policy_is_idempotent(self):
        manifest = "<manifest>\n<!-- Permissions -->\n<application />\n</manifest>"
        once = ensure_optional_native_networking(manifest)
        twice = ensure_optional_native_networking(once)
        self.assertEqual(once, twice)

    def test_native_plugin_disables_redirects(self):
        plugin = (ROOT / "upstream-customizations/trailence/android/app/src/main/java/org/trailence/routing/RastroxTripPlugin.java").read_text(encoding="utf-8")
        self.assertIn("connection.setInstanceFollowRedirects(false);", plugin)
        self.assertIn("private void validateRequest(", plugin)
        self.assertIn("api.deepseek.com", plugin)

    def test_fails_closed_when_no_safe_insertion_point_exists(self):
        with self.assertRaises(ValueError):
            ensure_optional_native_networking("<manifest></manifest>")


if __name__ == "__main__":
    unittest.main()
