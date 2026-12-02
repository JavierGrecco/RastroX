#!/usr/bin/env python3
"""Validate that a captured Android WebView PNG contains visible pixels."""
from __future__ import annotations

import json
import struct
import sys
import zlib
from pathlib import Path


PNG_SIGNATURE = b"\x89PNG\r\n\x1a\n"


def paeth(left: int, up: int, upper_left: int) -> int:
    predictor = left + up - upper_left
    distances = (
        abs(predictor - left),
        abs(predictor - up),
        abs(predictor - upper_left),
    )
    return (left, up, upper_left)[distances.index(min(distances))]


def inspect_png(path: Path) -> dict[str, int | float]:
    data = path.read_bytes()
    if not data.startswith(PNG_SIGNATURE):
        raise ValueError(f"{path} no es un PNG válido")

    offset = len(PNG_SIGNATURE)
    width = height = bit_depth = color_type = interlace = None
    compressed = bytearray()
    while offset + 12 <= len(data):
        length = struct.unpack(">I", data[offset:offset + 4])[0]
        chunk_type = data[offset + 4:offset + 8]
        chunk = data[offset + 8:offset + 8 + length]
        offset += 12 + length
        if chunk_type == b"IHDR":
            width, height, bit_depth, color_type, _, _, interlace = struct.unpack(">IIBBBBB", chunk)
        elif chunk_type == b"IDAT":
            compressed.extend(chunk)
        elif chunk_type == b"IEND":
            break

    if width is None or height is None or bit_depth != 8 or interlace != 0:
        raise ValueError("PNG debe ser de 8 bits, no entrelazado y declarar dimensiones")
    channels_by_type = {0: 1, 2: 3, 4: 2, 6: 4}
    channels = channels_by_type.get(color_type)
    if channels is None:
        raise ValueError(f"Tipo de color PNG no soportado: {color_type}")

    raw = zlib.decompress(bytes(compressed))
    stride = width * channels
    expected = height * (stride + 1)
    if len(raw) != expected:
        raise ValueError(f"PNG truncado: se esperaban {expected} bytes, hay {len(raw)}")

    previous = bytearray(stride)
    nonblack = 0
    buckets: set[tuple[int, int, int]] = set()
    cursor = 0
    for _ in range(height):
        filter_type = raw[cursor]
        source = raw[cursor + 1:cursor + 1 + stride]
        cursor += stride + 1
        reconstructed = bytearray(stride)
        for index, value in enumerate(source):
            left = reconstructed[index - channels] if index >= channels else 0
            up = previous[index]
            upper_left = previous[index - channels] if index >= channels else 0
            if filter_type == 0:
                predictor = 0
            elif filter_type == 1:
                predictor = left
            elif filter_type == 2:
                predictor = up
            elif filter_type == 3:
                predictor = (left + up) // 2
            elif filter_type == 4:
                predictor = paeth(left, up, upper_left)
            else:
                raise ValueError(f"Filtro PNG no soportado: {filter_type}")
            reconstructed[index] = (value + predictor) & 0xFF

        for index in range(0, stride, channels):
            if color_type == 0:
                red = green = blue = reconstructed[index]
            elif color_type == 2:
                red, green, blue = reconstructed[index:index + 3]
            elif color_type == 4:
                red = green = blue = reconstructed[index]
            else:
                red, green, blue = reconstructed[index:index + 3]
                alpha = reconstructed[index + 3]
                if alpha == 0:
                    red = green = blue = 0
            if max(red, green, blue) > 12:
                nonblack += 1
            buckets.add((red >> 4, green >> 4, blue >> 4))
        previous = reconstructed

    total = width * height
    return {
        "width": width,
        "height": height,
        "pixels": total,
        "nonblack_pixels": nonblack,
        "nonblack_ratio": nonblack / total,
        "color_buckets": len(buckets),
    }


def validate_screenshot(path: Path) -> dict[str, int | float]:
    stats = inspect_png(path)
    if stats["width"] < 240 or stats["height"] < 400:
        raise ValueError(f"Captura demasiado pequeña: {stats['width']}x{stats['height']}")
    if stats["nonblack_ratio"] < 0.01 or stats["color_buckets"] < 4:
        raise ValueError(
            "Captura vacía/negra: "
            f"{stats['nonblack_ratio']:.2%} píxeles visibles, "
            f"{stats['color_buckets']} grupos de color"
        )
    return stats


def main() -> int:
    if len(sys.argv) != 2:
        print(f"Uso: {Path(sys.argv[0]).name} CAPTURA.png", file=sys.stderr)
        return 2
    path = Path(sys.argv[1])
    try:
        stats = validate_screenshot(path)
    except (OSError, ValueError, zlib.error) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1
    print(json.dumps({"screenshot": str(path), **stats}, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
