from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import fetch_misiones_brouter_segments as fetcher


INDEX = """<!DOCTYPE HTML>
<html><body><pre>
<a href="W55_S30.rd5">W55_S30.rd5</a> 30-Nov-2026 01:03 37660378
<a href="W60_S30.rd5">W60_S30.rd5</a> 30-Nov-2026 01:03 11592475
</pre></body></html>
"""


class FetchMisionesSegmentsTests(unittest.TestCase):

    def test_parses_two_official_segments_with_matching_snapshot_date(self) -> None:
        entries = fetcher.parse_directory_index(INDEX)
        self.assertEqual(entries["W55_S30.rd5"], ("30-Nov-2026 01:03", 37660378))
        self.assertEqual(entries["W60_S30.rd5"], ("30-Nov-2026 01:03", 11592475))

    def test_rejects_missing_segment(self) -> None:
        with self.assertRaisesRegex(ValueError, "no publica los segmentos"):
            fetcher.parse_directory_index('<a href="W55_S30.rd5">W55_S30.rd5</a> 30-Nov-2026 01:03 12345')

    def test_rejects_mixed_publication_dates(self) -> None:
        mixed = INDEX.replace("30-Nov-2026 01:03 11592475", "29-Nov-2026 01:03 11592475")
        with self.assertRaisesRegex(ValueError, "misma fecha"):
            fetcher.parse_directory_index(mixed)

    def test_rejects_segment_sizes_outside_the_supported_range(self) -> None:
        oversized = INDEX.replace("37660378", str(fetcher.MAX_SEGMENT_BYTES + 1))
        with self.assertRaisesRegex(ValueError, "fuera de rango"):
            fetcher.parse_directory_index(oversized)


if __name__ == "__main__":
    unittest.main()
