#!/usr/bin/env python3
"""Create an offline RastroX map pack from an existing XYZ/TMS tile folder."""

from __future__ import annotations

import argparse
import json
import re
import sys
import zipfile
from pathlib import Path

MIME_BY_EXTENSION = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
}


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Empaqueta teselas locales tiles/z/x/y.png en un ZIP RastroX sin usar Internet."
    )
    parser.add_argument("--source", type=Path, required=True, help="Carpeta que contiene tiles/z/x/y.ext")
    parser.add_argument("--layer", required=True, help="Nombre exacto de la capa RastroX, por ejemplo osm")
    parser.add_argument("--scheme", choices=("xyz", "tms"), default="xyz", help="Esquema vertical usado por la fuente")
    parser.add_argument("--output", type=Path, required=True, help="ZIP de salida")
    parser.add_argument("--mime", choices=sorted(set(MIME_BY_EXTENSION.values())), help="MIME explícito (normalmente se infiere)")
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    source = args.source.expanduser().resolve()
    tile_root = source / "tiles"
    if not tile_root.is_dir():
        print(f"Falta el directorio {tile_root}", file=sys.stderr)
        return 2

    tiles: list[tuple[Path, str]] = []
    mime: str | None = args.mime
    for path in sorted(tile_root.rglob("*")):
        if not path.is_file():
            continue
        relative = path.relative_to(source).as_posix()
        match = re.fullmatch(r"tiles/(\d+)/(\d+)/(\d+)\.(png|jpg|jpeg|webp)", relative, re.IGNORECASE)
        if not match:
            print(f"Ruta de tesela inválida: {relative}", file=sys.stderr)
            return 2
        zoom, x, y = (int(match.group(index)) for index in (1, 2, 3))
        if zoom > 24 or x >= 2**zoom or y >= 2**zoom:
            print(f"Coordenadas fuera de rango: {relative}", file=sys.stderr)
            return 2
        inferred = MIME_BY_EXTENSION[path.suffix.lower()]
        if mime is None:
            mime = inferred
        elif mime != inferred:
            print("Todas las teselas deben usar el mismo formato de imagen/MIME.", file=sys.stderr)
            return 2
        tiles.append((path, relative))

    if not tiles or mime is None:
        print("No se encontraron teselas PNG, JPEG o WebP.", file=sys.stderr)
        return 2
    if len(tiles) > 100000:
        print("El paquete supera el límite de 100000 teselas.", file=sys.stderr)
        return 2
    if any(path.stat().st_size <= 0 or path.stat().st_size > 8 * 1024 * 1024 for path, _ in tiles):
        print("Cada tesela debe ocupar entre 1 byte y 8 MiB.", file=sys.stderr)
        return 2

    manifest = {
        "format": "rastrox-map-pack",
        "version": 1,
        "layer": args.layer,
        "scheme": args.scheme,
        "tileMimeFormat": mime,
    }
    output = args.output.expanduser().resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as archive:
        archive.writestr("rastrox-map-pack.json", json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")
        for path, relative in tiles:
            archive.write(path, relative)

    print(f"Paquete creado: {output}")
    print(f"Capa: {args.layer}; esquema: {args.scheme}; MIME: {mime}; teselas: {len(tiles)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
