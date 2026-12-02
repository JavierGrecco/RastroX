import importlib.util
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / "scripts" / "apply_upstream_customizations.py"


def load_customizer():
    spec = importlib.util.spec_from_file_location("rastrox_upstream_customizer", SCRIPT)
    if spec is None or spec.loader is None:
        raise RuntimeError("Could not load RastroX upstream customizer")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class ReplaceBetweenOnceIdempotencyTests(unittest.TestCase):
    def test_webview_debugging_is_enabled_before_bridge_creation(self) -> None:
        source = SCRIPT.read_text(encoding="utf-8")
        expected = '"    WebView.setWebContentsDebuggingEnabled(true);\\n    super.onCreate(savedInstanceState);'
        self.assertIn(expected, source)
        self.assertIn('main_activity_path = "android/app/src/main/java/org/trailence/MainActivity.java"', source)

    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.customizer = load_customizer()
        self.customizer.UPSTREAM = self.root

    def test_network_connectivity_marker_matches_replacement_on_second_run(self) -> None:
        target = self.root / "network.service.ts"
        target.write_text(
            "export class NetworkService {\n"
            "  private count = 0;\n"
            "\n"
            "}\n",
            encoding="utf-8",
        )
        replacement = (
            "  // Device connectivity only; this does not prove that Internet access is working.\n"
        )
        applied_marker = (
            "Device connectivity only; this does not prove that Internet access is working."
        )

        self.customizer.replace_between_once(
            "network.service.ts",
            "  private count = 0;",
            "\n\n}",
            replacement,
            applied_marker,
        )
        first_result = target.read_text(encoding="utf-8")
        self.assertIn(applied_marker, first_result)

        self.customizer.replace_between_once(
            "network.service.ts",
            "  private count = 0;",
            "\n\n}",
            replacement,
            applied_marker,
        )
        self.assertEqual(target.read_text(encoding="utf-8"), first_result)



    def test_webview_renderer_process_exit_is_handled_and_activity_recreated(self) -> None:
        source = SCRIPT.read_text(encoding="utf-8")
        for marker in (
            "onRenderProcessGone(WebView view, RenderProcessGoneDetail detail)",
            "view.destroy();",
            "rendererRecoveryScheduled",
            "new Handler(Looper.getMainLooper()).post",
            "recreate();",
            "return true;",
        ):
            self.assertIn(marker, source)


    def test_webview_page_load_is_logged_after_renderer_recreation(self) -> None:
        source = SCRIPT.read_text(encoding="utf-8")
        self.assertIn("onPageLoaded(WebView view)", source)
        self.assertIn("RastroX WebView page loaded:", source)
        self.assertIn("RastroX WebView commit visible:", source)

if __name__ == "__main__":
    unittest.main()
