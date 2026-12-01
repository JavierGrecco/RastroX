#!/usr/bin/env python3
"""Fetch the official weekly BRouter segments needed for the first Misiones pack."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import urllib.request
import zipfile
from datetime import datetime
from pathlib import Path

BASE_URL = "https://brouter.de/brouter/segments4/"
REQUIRED_SEGMENTS = ("W60_S30.rd5", "W55_S30.rd5")
MAX_SEGMENT_BYTES = 256 * 1024 * 1024
REGION = {
    "id": "misiones-frontera",
    "name": "Misiones y frontera Brasil",
    "west": -57.5,
    "south": -28.5,
    "east": -53.5,
    "north": -25.5,
}
ATTRIBUTION = "© OpenStreetMap contributors; processed and distributed as BRouter routing segments"


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Descarga los segmentos oficiales BRouter de la primera región Misiones y crea el ZIP RastroX."
    )
    parser.add_argument("--output", type=Path, required=True, help="Ruta del ZIP regional de salida")
    parser.add_argument("--keep-source", type=Path, help="Directorio opcional donde conservar los .rd5 descargados")
    return parser.parse_args()


def parse_directory_index(html: str, required: tuple[str, ...] = REQUIRED_SEGMENTS) -> dict[str, tuple[str, int]]:
    """Return filename -> (Apache last-modified string, advertised size)."""
    entries: dict[str, tuple[str, int]] = {}
    pattern = re.compile(
        r'<a\s+href=["\'](?P<name>[^"\']+)["\'][^>]*>[^<]*</a>\s+'
        r'(?P<date>\d{2}-[A-Za-z]{3}-\d{4}\s+\d{2}:\d{2})\s+'
        r'(?P<size>\d+)',
        re.IGNORECASE,
    )
    for line in html.splitlines():
        match = pattern.search(line)
        if not match:
            continue
        name = match.group("name")
        if name not in required:
            continue
        size = int(match.group("size"))
        if size <= 0 or size > MAX_SEGMENT_BYTES:
            raise ValueError(f"Tamaño anunciado fuera de rango para {name}: {size}")
        entries[name] = (match.group("date"), size)

    missing = [name for name in required if name not in entries]
    if missing:
        raise ValueError("El índice oficial no publica los segmentos requeridos: " + ", ".join(missing))
    dates = {entry[0] for entry in entries.values()}
    if len(dates) != 1:
        raise ValueError("Los segmentos requeridos no pertenecen a la misma fecha de publicación.")
    return entries


def fetch_bytes(url: str) -> bytes:
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "RastroX-BRouter-regional-pack/1.0"},
    )
    with urllib.request.urlopen(request, timeout=90) as response:
        if getattr(response, "status", 200) != 200:
            raise RuntimeError(f"Descarga HTTP no exitosa ({response.status}): {url}")
        chunks: list[bytes] = []
        total = 0
        while True:
            chunk = response.read(1024 * 1024)
            if not chunk:
                break
            total += len(chunk)
            if total > MAX_SEGMENT_BYTES:
                raise ValueError(f"El archivo supera el límite de {MAX_SEGMENT_BYTES} bytes: {url}")
            chunks.append(chunk)
        return b"".join(chunks)


def main() -> int:
    args = parse_args()
    output = args.output.expanduser().resolve()
    output.parent.mkdir(parents=True, exist_ok=True)

    index_html = fetch_bytes(BASE_URL).decode("utf-8", errors="replace")
    entries = parse_directory_index(index_html)
    modified = next(iter(entries.values()))[0]
    data_date = datetime.strptime(modified, "%d-%b-%Y %H:%M").date().isoformat()

    temporary = tempfile.TemporaryDirectory(prefix="rastrox-brouter-misiones-")
    temp_dir = Path(temporary.name)
    source_dir = args.keep_source.expanduser().resolve() if args.keep_source else temp_dir / "segments"
    source_dir.mkdir(parents=True, exist_ok=True)

    try:
        for name in REQUIRED_SEGMENTS:
            modified_for_file, expected_size = entries[name]
            if modified_for_file != modified:
                raise ValueError("Los archivos no comparten la misma fecha de publicación.")
            data = fetch_bytes(BASE_URL + name)
            if len(data) != expected_size:
                raise ValueError(
                    f"Tamaño real incorrecto para {name}: {len(data)}; el índice anuncia {expected_size}"
                )
            (source_dir / name).write_bytes(data)
            print(f"{name}: {len(data)} bytes · SHA-256 {hashlib.sha256(data).hexdigest()}")

        generator = Path(__file__).resolve().with_name("create_rastrox_brouter_pack.py")
        command = [
            sys.executable, str(generator),
            "--source", str(source_dir),
            "--region-id", REGION["id"],
            "--region-name", REGION["name"],
            "--west", str(REGION["west"]),
            "--south", str(REGION["south"]),
            "--east", str(REGION["east"]),
            "--north", str(REGION["north"]),
            "--data-date", data_date,
            "--source-name", "BRouter official weekly OSM routing segments",
            "--source-url", BASE_URL,
            "--attribution", ATTRIBUTION,
            "--output", str(output),
        ]
        subprocess.run(command, check=True)

        with zipfile.ZipFile(output) as archive:
            manifest = json.loads(archive.read("rastrox-brouter-pack.json"))
        print(f"Fecha de datos OSM/BRouter: {data_date}")
        print(f"Segmentos empaquetados: {len(manifest['segments'])}")
        print(f"Paquete creado: {output} ({output.stat().st_size} bytes)")
        return 0
    finally:
        temporary.cleanup()


if __name__ == "__main__":
    raise SystemExit(main())
