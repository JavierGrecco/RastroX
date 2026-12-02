import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / ".github/workflows/android-ci.yml"


class AndroidEmulatorWorkflowTests(unittest.TestCase):
    def test_linux_emulator_explicitly_allows_software_cpu_emulation(self) -> None:
        source = WORKFLOW.read_text(encoding="utf-8")
        self.assertIn('ANDROID_I_WANT_MY_TCG: "yes"', source)
        self.assertRegex(
            source,
            r"(?ms)- name: Install and launch APK on Android emulator\\n        uses: reactivecircus/android-emulator-runner@v2\\n        env:\\n          ANDROID_I_WANT_MY_TCG: \\"yes\\"\\n        with:",
        )
        self.assertIn("emulator-boot-timeout: 900", source)
        self.assertIn("api-level: 36", source)
        self.assertIn("reactivecircus/android-emulator-runner@v2", source)
        self.assertIn("branches: [main, ux/offline-readiness-user-research]", source)


if __name__ == "__main__":
    unittest.main()
