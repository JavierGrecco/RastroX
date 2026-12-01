#!/usr/bin/env python3
"""Fetch only the official sherpa-onnx JNI shared libraries needed by RastroX."""

from __future__ import annotations

import hashlib
import os
from pathlib import Path
import sys
import tarfile
import tempfile
from urllib.request import Request, urlopen

VERSION = "1.13.8"
URL = f"https://github.com/k2-fsa/sherpa-onnx/releases/download/v{VERSION}/sherpa-onnx-v{VERSION}-android.tar.bz2"
SHA256 = "2ff63469a71cb6009aa2e3ed5f4a670f8abdcbe4bb9ffd23776afc792a6b4f44"
ABIS = ("arm64-v8a", "armeabi-v7a", "x86", "x86_64")
LIBRARIES = ("libonnxruntime.so", "libsherpa-onnx-jni.so")


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download_archive(cache_file: Path) -> Path:
    cache_file.parent.mkdir(parents=True, exist_ok=True)
    if cache_file.is_file() and sha256(cache_file) == SHA256:
        return cache_file
    cache_file.unlink(missing_ok=True)

    request = Request(URL, headers={"User-Agent": "RastroX-build/1.0"})
    digest = hashlib.sha256()
    total = 0
    with urlopen(request, timeout=60) as response:
        with tempfile.NamedTemporaryFile(dir=cache_file.parent, delete=False) as tmp:
            temp_path = Path(tmp.name)
            while True:
                chunk = response.read(1024 * 1024)
                if not chunk:
                    break
                total += len(chunk)
                if total > 100 * 1024 * 1024:
                    raise RuntimeError("El runtime descargado supera el tamaño esperado.")
                digest.update(chunk)
                tmp.write(chunk)
            tmp.flush()
            os.fsync(tmp.fileno())

    if digest.hexdigest() != SHA256:
        temp_path.unlink(missing_ok=True)
        raise RuntimeError("El SHA-256 del runtime sherpa-onnx no coincide con el release oficial.")
    os.replace(temp_path, cache_file)
    return cache_file


def extract_libraries(archive: Path, output: Path) -> None:
    found: set[tuple[str, str]] = set()
    output.mkdir(parents=True, exist_ok=True)

    with tarfile.open(archive, mode="r:bz2") as bundle:
        for member in bundle:
            if not member.isfile() or member.issym() or member.islnk():
                continue
            parts = Path(member.name).parts
            if "jniLibs" not in parts:
                continue
            index = parts.index("jniLibs")
            if len(parts) < index + 3:
                continue
            abi, filename = parts[index + 1], parts[-1]
            if abi not in ABIS or filename not in LIBRARIES:
                continue

            source = bundle.extractfile(member)
            if source is None:
                raise RuntimeError(f"No se pudo leer {member.name}")
            destination_dir = output / abi
            destination_dir.mkdir(parents=True, exist_ok=True)
            destination = destination_dir / filename
            temp_destination = destination.with_suffix(destination.suffix + ".part")
            with source, temp_destination.open("wb") as target:
                while True:
                    data = source.read(1024 * 1024)
                    if not data:
                        break
                    target.write(data)
                target.flush()
                os.fsync(target.fileno())
            if temp_destination.stat().st_size < 1024 * 1024:
                temp_destination.unlink(missing_ok=True)
                raise RuntimeError(f"La biblioteca {member.name} parece incompleta.")
            os.replace(temp_destination, destination)
            found.add((abi, filename))

    missing = [(abi, lib) for abi in ABIS for lib in LIBRARIES if (abi, lib) not in found]
    if missing:
        raise RuntimeError("Faltan bibliotecas nativas en el release oficial: " + ", ".join(f"{a}/{b}" for a, b in missing))


def main() -> int:
    if len(sys.argv) != 2:
        print("Uso: download_sherpa_android_runtime.py <android/app/src/main/jniLibs>", file=sys.stderr)
        return 2

    output = Path(sys.argv[1]).resolve()
    cache = Path.home() / ".cache" / "rastrox" / f"sherpa-onnx-v{VERSION}-android.tar.bz2"
    try:
        archive = download_archive(cache)
        extract_libraries(archive, output)
        print(f"Runtime sherpa-onnx v{VERSION} verificado e instalado en {output}")
        return 0
    except Exception as error:
        print(f"Error preparando runtime sherpa-onnx: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
