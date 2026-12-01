#!/usr/bin/env python3
"""Create a verifiable local RastroX/BRouter segment pack from .rd5 files."""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import zipfile
from datetime import date
from pathlib import Path

ENGINE_VERSION = "1.7.10"
MAX_SEGMENTS = 32
MAX_SEGMENT_BYTES = 256 * 1024 * 1024
MAX_TOTAL_BYTES = 1024 * 1024 * 1024
SEGMENT_NAME = re.compile(r"^[EW][0-9]{1,3}_[NS][0-9]{1,2}\.rd5$")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Empaqueta segmentos .rd5 de BRouter con manifiesto, atribución OSM y SHA-256."
    )
    parser.add_argument("--source", type=Path, required=True, help="Directorio que contiene archivos .rd5")
    parser.add_argument("--region-id", required=True, help="ID estable, por ejemplo misiones-border-2026")
    parser.add_argument("--region-name", required=True, help="Nombre legible de la región")
    parser.add_argument("--west", type=float, required=True)
    parser.add_argument("--south", type=float, required=True)
    parser.add_argument("--east", type=float, required=True)
    parser.add_argument("--north", type=float, required=True)
    parser.add_argument("--data-date", required=True, help="Fecha de los datos OSM en formato YYYY-MM-DD")
    parser.add_argument("--source-name", default="OpenStreetMap regional extract")
    parser.add_argument("--source-url", required=True, help="URL o referencia verificable de la fuente del PBF")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument(
        "--attribution",
        default="© OpenStreetMap contributors",
        help="Texto de atribución que se conservará dentro del paquete",
    )
    return parser.parse_args()


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def main() -> int:
    args = parse_args()
    source = args.source.expanduser().resolve()
    if not source.is_dir():
        print(f"No existe el directorio de origen: {source}", file=sys.stderr)
        return 2
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", args.region_id):
        print("El ID regional debe contener solo minúsculas, números, guion y guion bajo.", file=sys.stderr)
        return 2
    if not args.region_name.strip() or not args.source_url.strip():
        print("La región y la URL de origen no pueden estar vacías.", file=sys.stderr)
        return 2
    if "openstreetmap contributors" not in args.attribution.lower():
        print("La atribución debe identificar a OpenStreetMap contributors.", file=sys.stderr)
        return 2
    if not (-180 <= args.west < args.east <= 180 and -90 <= args.south < args.north <= 90):
        print("Los límites geográficos son inválidos.", file=sys.stderr)
        return 2
    try:
        date.fromisoformat(args.data_date)
    except ValueError:
        print("--data-date debe usar YYYY-MM-DD.", file=sys.stderr)
        return 2

    files = sorted(path for path in source.glob("*.rd5") if path.is_file())
    if not files:
        print("No se encontraron segmentos .rd5.", file=sys.stderr)
        return 2
    if len(files) > MAX_SEGMENTS:
        print(f"El paquete supera el límite de {MAX_SEGMENTS} segmentos.", file=sys.stderr)
        return 2

    total = 0
    descriptors = []
    for path in files:
        if not SEGMENT_NAME.fullmatch(path.name):
            print(f"Nombre de segmento inválido: {path.name}", file=sys.stderr)
            return 2
        size = path.stat().st_size
        if size <= 0 or size > MAX_SEGMENT_BYTES:
            print(f"Tamaño de segmento fuera de rango: {path.name}", file=sys.stderr)
            return 2
        total += size
        if total > MAX_TOTAL_BYTES:
            print("El paquete supera el límite total de 1 GiB.", file=sys.stderr)
            return 2
        descriptors.append({"file": path.name, "sizeBytes": size, "sha256": sha256(path)})

    manifest = {
        "format": "rastrox-brouter-segment-pack",
        "version": 1,
        "engineVersion": ENGINE_VERSION,
        "region": {
            "id": args.region_id,
            "name": args.region_name.strip(),
            "bounds": {
                "west": args.west,
                "south": args.south,
                "east": args.east,
                "north": args.north,
            },
        },
        "source": {
            "name": args.source_name,
            "url": args.source_url,
            "dataDate": args.data_date,
            "license": "ODbL-1.0",
            "attribution": args.attribution,
        },
        "segments": descriptors,
    }

    output = args.output.expanduser().resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_STORED, allowZip64=True) as archive:
        archive.writestr("rastrox-brouter-pack.json", json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
        for path in files:
            archive.write(path, f"segments4/{path.name}")

    print(f"Paquete BRouter creado: {output}")
    print(f"Región: {args.region_name}; segmentos: {len(files)}; tamaño: {total} bytes")
    print("Licencia de datos: ODbL-1.0; atribución OSM incluida.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
