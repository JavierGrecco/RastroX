import json
import struct
import tempfile
import unittest
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
VALIDATOR = ROOT / "scripts/validate_emulator_screenshot.py"


def make_png(width: int, height: int, pixel) -> bytes:
    def chunk(kind: bytes, payload: bytes) -> bytes:
        return (
            struct.pack(">I", len(payload))
            + kind
            + payload
            + struct.pack(">I", zlib.crc32(kind + payload) & 0xFFFFFFFF)
        )

    rows = bytearray()
    for y in range(height):
        rows.append(0)
        for x in range(width):
            rows.extend(pixel(x, y))
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(bytes(rows)))
        + chunk(b"IEND", b"")
    )


class EmulatorScreenshotValidationTests(unittest.TestCase):
    def run_validator(self, png: bytes) -> tuple[int, str]:
        with tempfile.TemporaryDirectory() as directory:
            image = Path(directory) / "capture.png"
            image.write_bytes(png)
            import subprocess
            import sys
            result = subprocess.run(
                [sys.executable, str(VALIDATOR), str(image)],
                capture_output=True,
                text=True,
                check=False,
            )
            return result.returncode, result.stdout + result.stderr

    def test_rejects_black_emulator_capture(self) -> None:
        png = make_png(480, 800, lambda _x, _y: (0, 0, 0))
        code, output = self.run_validator(png)
        self.assertEqual(code, 1)
        self.assertIn("Captura vacía/negra", output)

    def test_accepts_nonblank_webview_capture(self) -> None:
        png = make_png(
            480,
            800,
            lambda x, y: ((x * 3) % 256, (y * 5) % 256, ((x + y) * 7) % 256),
        )
        code, output = self.run_validator(png)
        self.assertEqual(code, 0, output)
        stats = json.loads(output)
        self.assertGreater(stats["nonblack_ratio"], 0.99)
        self.assertGreater(stats["color_buckets"], 8)


if __name__ == "__main__":
    unittest.main()
