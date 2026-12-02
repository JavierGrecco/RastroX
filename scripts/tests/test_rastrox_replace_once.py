import importlib.util
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "apply_tts_customizations.py"


def load_customizer():
    spec = importlib.util.spec_from_file_location("rastrox_tts_customizer", SCRIPT)
    if spec is None or spec.loader is None:
        raise RuntimeError("Could not load RastroX customizer")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class ReplaceOnceTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.customizer = load_customizer()
        self.customizer.UPSTREAM = self.root

    def test_nonempty_replacement_is_idempotent(self) -> None:
        target = self.root / "sample.txt"
        target.write_text("before value", encoding="utf-8")
        self.customizer.replace_once("sample.txt", "before value", "after value")
        self.assertEqual(target.read_text(encoding="utf-8"), "after value")
        self.customizer.replace_once("sample.txt", "before value", "after value")
        self.assertEqual(target.read_text(encoding="utf-8"), "after value")

    def test_replacement_that_preserves_anchor_is_idempotent(self) -> None:
        target = self.root / "preferences.ts"
        before = "import { DropFileTarget } from '@trailence/utils/drop-file-target.directive';"
        after = "import { RastroXTtsService } from '@trailence/services/rastrox/rastrox-tts.service';\\n" + before
        target.write_text(before + "\\n", encoding="utf-8")
        self.customizer.replace_once("preferences.ts", before, after)
        expected = after + "\\n"
        self.assertEqual(target.read_text(encoding="utf-8"), expected)
        self.customizer.replace_once("preferences.ts", before, after)
        self.assertEqual(target.read_text(encoding="utf-8"), expected)

    def test_replacement_does_not_skip_when_target_is_substring_of_sibling(self) -> None:
        target = self.root / "menu.scss"
        target.write_text(
            "    min-height: 48px;\\n"
            "  min-height: 36px;\\n",
            encoding="utf-8",
        )
        self.customizer.replace_once(
            "menu.scss",
            "  min-height: 36px;",
            "  min-height: 48px;",
        )
        self.assertEqual(
            target.read_text(encoding="utf-8"),
            "    min-height: 48px;\\n  min-height: 48px;\\n",
        )

    def test_replacement_that_contains_its_anchor_is_idempotent(self) -> None:
        target = self.root / "preferences.ts"
        anchor = "import { DropFileTarget } from '@trailence/utils/drop-file-target.directive';"
        replacement = (
            "import { RastroXTtsService, RastroXTtsVoice } from '@trailence/services/rastrox/rastrox-tts.service';\\n"
            + anchor
        )
        target.write_text(anchor + "\\n", encoding="utf-8")
        self.customizer.replace_once("preferences.ts", anchor, replacement)
        self.customizer.replace_once("preferences.ts", anchor, replacement)
        content = target.read_text(encoding="utf-8")
        self.assertEqual(content.count("RastroXTtsService"), 1)
        self.assertEqual(content.count("DropFileTarget"), 1)

    def test_empty_replacement_really_removes_permission_and_is_idempotent(self) -> None:
        target = self.root / "AndroidManifest.xml"
        target.write_text(
            '<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />\n'
            '<uses-permission android:name="android.permission.INTERNET" />\n',
            encoding="utf-8",
        )
        self.customizer.replace_once(
            "AndroidManifest.xml",
            '<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />\n',
            "",
        )
        content = target.read_text(encoding="utf-8")
        self.assertNotIn("ACCESS_BACKGROUND_LOCATION", content)
        self.assertIn("android.permission.INTERNET", content)
        self.customizer.replace_once(
            "AndroidManifest.xml",
            '<uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />\n',
            "",
        )
        self.assertEqual(target.read_text(encoding="utf-8"), content)

    def test_ambiguous_replacement_fails_closed(self) -> None:
        target = self.root / "sample.txt"
        target.write_text("before before", encoding="utf-8")
        with self.assertRaises(SystemExit):
            self.customizer.replace_once("sample.txt", "before", "after")


if __name__ == "__main__":
    unittest.main()
