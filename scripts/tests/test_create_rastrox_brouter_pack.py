from __future__ import annotations

import contextlib
import hashlib
import io
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import create_rastrox_brouter_pack as pack


class CreateBRouterPackTests(unittest.TestCase):

    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.source = self.root / "segments"
        self.source.mkdir()
        self.output = self.root / "region.zip"
        self.segment = self.source / "W55_S30.rd5"
        self.segment.write_bytes(b"test-rd5-segment-data")

    def tearDown(self) -> None:
        self.temp.cleanup()

    def run_cli(self, **overrides: object) -> tuple[int, str, str]:
        values: dict[str, object] = {
            "--source": self.source,
            "--region-id": "misiones-border-2026",
            "--region-name": "Misiones y frontera",
            "--west": -57.5,
            "--south": -28.5,
            "--east": -53.5,
            "--north": -25.5,
            "--data-date": "2026-11-30",
            "--source-url": "https://download.geofabrik.de/south-america/argentina.html",
            "--output": self.output,
        }
        values.update(overrides)
        argv = ["create_rastrox_brouter_pack.py"]
        for key, value in values.items():
            argv.extend([key, str(value)])
        stdout = io.StringIO()
        stderr = io.StringIO()
        with patch.object(sys, "argv", argv), contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            result = pack.main()
        return result, stdout.getvalue(), stderr.getvalue()

    def test_creates_manifest_and_hashes_for_valid_rd5_segments(self) -> None:
        result, stdout, stderr = self.run_cli()
        self.assertEqual(result, 0, stderr)
        self.assertIn("Paquete BRouter creado", stdout)
        with zipfile.ZipFile(self.output) as archive:
            manifest = json.loads(archive.read("rastrox-brouter-pack.json"))
            self.assertEqual(manifest["format"], "rastrox-brouter-segment-pack")
            self.assertEqual(manifest["engineVersion"], "1.7.10")
            self.assertEqual(manifest["region"]["id"], "misiones-border-2026")
            self.assertEqual(manifest["source"]["license"], "ODbL-1.0")
            self.assertIn("OpenStreetMap contributors", manifest["source"]["attribution"])
            descriptor = manifest["segments"][0]
            self.assertEqual(descriptor["file"], self.segment.name)
            self.assertEqual(descriptor["sizeBytes"], self.segment.stat().st_size)
            self.assertEqual(descriptor["sha256"], hashlib.sha256(self.segment.read_bytes()).hexdigest())
            self.assertEqual(archive.read("segments4/" + self.segment.name), self.segment.read_bytes())

    def test_rejects_empty_source_and_invalid_segment_names(self) -> None:
        self.segment.unlink()
        result, _, error = self.run_cli()
        self.assertEqual(result, 2)
        self.assertIn("No se encontraron segmentos", error)

        invalid = self.source / "not-a-brouter-segment.rd5"
        invalid.write_bytes(b"data")
        result, _, error = self.run_cli()
        self.assertEqual(result, 2)
        self.assertIn("Nombre de segmento inválido", error)

    def test_rejects_invalid_attribution_bounds_and_dates(self) -> None:
        result, _, error = self.run_cli(**{"--attribution": "Fuente sin atribución"})
        self.assertEqual(result, 2)
        self.assertIn("OpenStreetMap contributors", error)

        result, _, error = self.run_cli(**{"--west": 10, "--east": -10})
        self.assertEqual(result, 2)
        self.assertIn("límites geográficos", error)

        result, _, error = self.run_cli(**{"--data-date": "mañana"})
        self.assertEqual(result, 2)
        self.assertIn("YYYY-MM-DD", error)

    def test_rejects_invalid_region_identifiers(self) -> None:
        result, _, error = self.run_cli(**{"--region-id": "../misiones"})
        self.assertEqual(result, 2)
        self.assertIn("ID regional", error)


if __name__ == "__main__":
    unittest.main()
