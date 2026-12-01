#!/usr/bin/env python3
"""Fetch the official weekly BRouter segments needed for the first Misiones pack."""
from __future__ import annotations
import argparse, hashlib, json, re, subprocess, sys, tempfile, urllib.request, zipfile
from datetime import datetime
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse

BASE_URL = "https://brouter.de/brouter/segments4/"
REQUIRED_SEGMENTS = ("W60_S30.rd5", "W55_S30.rd5")
MAX_SEGMENT_BYTES = 256 * 1024 * 1024
REGION = {
    "id": "misiones-frontera", "name": "Misiones y frontera Brasil",
    "west": -57.5, "south": -28.5, "east": -53.5, "north": -25.5,
}
ATTRIBUTION = "© OpenStreetMap contributors; processed and distributed as BRouter routing segments"


class ApacheIndexParser(HTMLParser):
    """Collect listing rows from either Apache <pre> or table autoindex output."""
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.text_parts: list[str] = []
        self.links: list[tuple[str, str]] = []
        self.current_href: str | None = None
        self.current_link_text: list[str] = []
        self.rows: list[tuple[str, list[tuple[str, str]]]] = []

    def flush(self) -> None:
        text = " ".join(part.strip() for part in self.text_parts if part.strip())
        if text or self.links:
            self.rows.append((text, list(self.links)))
        self.text_parts.clear()
        self.links.clear()

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in {"tr", "br"}:
            self.flush()
        if tag == "td":
            self.text_parts.append(" ")
        if tag == "a":
            self.current_href = dict(attrs).get("href")
            self.current_link_text = []

    def handle_data(self, data: str) -> None:
        if "\n" in data:
            parts = data.split("\n")
            for index, part in enumerate(parts):
                if part:
                    self.text_parts.append(part)
                    if self.current_href:
                        self.current_link_text.append(part)
                if index < len(parts) - 1:
                    self.flush()
        else:
            self.text_parts.append(data)
            if self.current_href:
                self.current_link_text.append(data)

    def handle_endtag(self, tag: str) -> None:
        if tag == "a":
            if self.current_href:
                self.links.append((self.current_href, "".join(self.current_link_text).strip()))
            self.current_href = None
            self.current_link_text = []
        elif tag == "tr":
            self.flush()


def parse_directory_index(html_text: str, required: tuple[str, ...] = REQUIRED_SEGMENTS) -> dict[str, tuple[str, int]]:
    parser = ApacheIndexParser()
    parser.feed(html_text)
    parser.close()
    parser.flush()
    entries: dict[str, tuple[str, int]] = {}
    date_pattern = re.compile(r"(\d{2}-[A-Za-z]{3}-\d{4}\s+\d{2}:\d{2})")
    for row_text, links in parser.rows:
        for href, label in links:
            name = Path(urlparse(href).path).name or label
            if name not in required:
                continue
            date_match = date_pattern.search(row_text)
            if not date_match:
                raise ValueError(f"No se pudo leer la fecha del índice para {name}.")
            size_tokens = re.findall(r"(?<![A-Za-z])\d+(?![A-Za-z])", row_text[date_match.end():])
            if not size_tokens:
                raise ValueError(f"No se pudo leer el tamaño publicado para {name}.")
            size = int(size_tokens[-1])
            if size <= 0 or size > MAX_SEGMENT_BYTES:
                raise ValueError(f"Tamaño anunciado fuera de rango para {name}: {size}")
            entries[name] = (date_match.group(1), size)
    missing = [name for name in required if name not in entries]
    if missing:
        compact = re.compile(
            r'<a\s+href=["\'](?P<name>[^"\']+)["\'][^>]*>[^<]*</a>\s+'
            r'(?P<date>\d{2}-[A-Za-z]{3}-\d{4}\s+\d{2}:\d{2})\s+(?P<size>\d+)',
            re.IGNORECASE,
        )
        for line in html_text.splitlines():
            match = compact.search(line)
            if match and match.group("name") in required:
                entries[match.group("name")] = (match.group("date"), int(match.group("size")))
        missing = [name for name in required if name not in entries]
    if missing:
        raise ValueError("El índice oficial no publica los segmentos requeridos: " + ", ".join(missing))
    if len({entry[0] for entry in entries.values()}) != 1:
        raise ValueError("Los segmentos requeridos no pertenecen a la misma fecha de publicación.")
    return entries


def fetch_bytes(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "RastroX-BRouter-regional-pack/1.0"})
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
    parser = argparse.ArgumentParser(description="Descarga los segmentos oficiales BRouter de Misiones y crea el ZIP RastroX.")
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--keep-source", type=Path)
    args = parser.parse_args()
    output = args.output.expanduser().resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    index_html = fetch_bytes(BASE_URL).decode("utf-8", errors="replace")
    entries = parse_directory_index(index_html)
    modified = next(iter(entries.values()))[0]
    data_date = datetime.strptime(modified, "%d-%b-%Y %H:%M").date().isoformat()
    temporary = tempfile.TemporaryDirectory(prefix="rastrox-brouter-misiones-")
    source_dir = args.keep_source.expanduser().resolve() if args.keep_source else Path(temporary.name) / "segments"
    source_dir.mkdir(parents=True, exist_ok=True)
    try:
        for name in REQUIRED_SEGMENTS:
            _, expected_size = entries[name]
            data = fetch_bytes(BASE_URL + name)
            if len(data) != expected_size:
                raise ValueError(f"Tamaño real incorrecto para {name}: {len(data)}; el índice anuncia {expected_size}")
            (source_dir / name).write_bytes(data)
            print(f"{name}: {len(data)} bytes · SHA-256 {hashlib.sha256(data).hexdigest()}")
        generator = Path(__file__).resolve().with_name("create_rastrox_brouter_pack.py")
        command = [
            sys.executable, str(generator), "--source", str(source_dir),
            "--region-id", REGION["id"], "--region-name", REGION["name"],
            "--west", str(REGION["west"]), "--south", str(REGION["south"]),
            "--east", str(REGION["east"]), "--north", str(REGION["north"]),
            "--data-date", data_date, "--source-name", "BRouter official weekly OSM routing segments",
            "--source-url", BASE_URL, "--attribution", ATTRIBUTION, "--output", str(output),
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
