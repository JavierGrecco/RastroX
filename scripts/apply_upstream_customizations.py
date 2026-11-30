#!/usr/bin/env python3
"""Apply deterministic RastroX adaptations to the pinned Trailence source."""

from pathlib import Path
import json
import shutil

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = ROOT / "upstream" / "trailence-front"
FIT_PARSER = ROOT / "upstream" / "fit-parser"
CUSTOM_FILES = ROOT / "upstream-customizations" / "trailence"

TRANSLATIONS = {
  "en": {
    "title": "Saved destinations",
    "tap_map": "Tap the map to save a destination.",
    "use_current_location": "Use current location",
    "add_manually": "Add manually",
    "paste_link": "Paste a Google Maps link, geo: URI or coordinates",
    "read_link": "Read",
    "list_title": "Your destinations",
    "empty": "No destinations saved yet. Tap the map, use GPS or paste coordinates.",
    "show": "Show on map",
    "edit": "Edit",
    "delete": "Delete",
    "delete_title": "Delete destination",
    "confirm_delete": "Delete “{{1}}” from your saved destinations?",
    "cancel": "Cancel",
    "add_title": "New destination",
    "edit_title": "Edit destination",
    "name": "Name",
    "description": "Notes",
    "latitude": "Latitude",
    "longitude": "Longitude",
    "save": "Save",
    "name_required": "Enter a name for this destination.",
    "coordinates_invalid": "Enter valid latitude and longitude.",
    "parse_error": "No coordinates were found in that text. Short links may need to be opened first.",
    "gps_error": "Could not read the current GPS position.",
    "save_error": "Could not save this destination."
  },
  "es": {
    "title": "Mis destinos",
    "tap_map": "Tocá el mapa para guardar un destino.",
    "use_current_location": "Usar mi ubicación",
    "add_manually": "Agregar manualmente",
    "paste_link": "Pegá un enlace de Google Maps, URI geo: o coordenadas",
    "read_link": "Leer",
    "list_title": "Tus destinos",
    "empty": "Todavía no guardaste destinos. Tocá el mapa, usá el GPS o pegá coordenadas.",
    "show": "Ver en el mapa",
    "edit": "Editar",
    "delete": "Eliminar",
    "delete_title": "Eliminar destino",
    "confirm_delete": "¿Eliminar “{{1}}” de tus destinos guardados?",
    "cancel": "Cancelar",
    "add_title": "Nuevo destino",
    "edit_title": "Editar destino",
    "name": "Nombre",
    "description": "Notas",
    "latitude": "Latitud",
    "longitude": "Longitud",
    "save": "Guardar",
    "name_required": "Ingresá un nombre para el destino.",
    "coordinates_invalid": "Ingresá una latitud y longitud válidas.",
    "parse_error": "No encontramos coordenadas en ese texto. Los enlaces cortos pueden necesitar abrirse primero.",
    "gps_error": "No se pudo obtener la ubicación GPS actual.",
    "save_error": "No se pudo guardar el destino."
  },
  "de": {
    "title": "Gespeicherte Ziele",
    "tap_map": "Tippe auf die Karte, um ein Ziel zu speichern.",
    "use_current_location": "Aktuellen Standort verwenden",
    "add_manually": "Manuell hinzufügen",
    "paste_link": "Google-Maps-Link, geo:-URI oder Koordinaten einfügen",
    "read_link": "Lesen",
    "list_title": "Deine Ziele",
    "empty": "Noch keine Ziele gespeichert. Tippe auf die Karte, verwende GPS oder füge Koordinaten ein.",
    "show": "Auf Karte anzeigen",
    "edit": "Bearbeiten",
    "delete": "Löschen",
    "delete_title": "Ziel löschen",
    "confirm_delete": "„{{1}}“ aus deinen gespeicherten Zielen löschen?",
    "cancel": "Abbrechen",
    "add_title": "Neues Ziel",
    "edit_title": "Ziel bearbeiten",
    "name": "Name",
    "description": "Notizen",
    "latitude": "Breitengrad",
    "longitude": "Längengrad",
    "save": "Speichern",
    "name_required": "Gib einen Namen für dieses Ziel ein.",
    "coordinates_invalid": "Gib gültige Koordinaten ein.",
    "parse_error": "In diesem Text wurden keine Koordinaten gefunden. Kurze Links müssen möglicherweise zuerst geöffnet werden.",
    "gps_error": "Der aktuelle GPS-Standort konnte nicht gelesen werden.",
    "save_error": "Das Ziel konnte nicht gespeichert werden."
  },
  "fr": {
    "title": "Destinations enregistrées",
    "tap_map": "Touchez la carte pour enregistrer une destination.",
    "use_current_location": "Utiliser ma position",
    "add_manually": "Ajouter manuellement",
    "paste_link": "Coller un lien Google Maps, un URI geo: ou des coordonnées",
    "read_link": "Lire",
    "list_title": "Vos destinations",
    "empty": "Aucune destination enregistrée. Touchez la carte, utilisez le GPS ou collez des coordonnées.",
    "show": "Voir sur la carte",
    "edit": "Modifier",
    "delete": "Supprimer",
    "delete_title": "Supprimer la destination",
    "confirm_delete": "Supprimer « {{1}} » de vos destinations enregistrées ?",
    "cancel": "Annuler",
    "add_title": "Nouvelle destination",
    "edit_title": "Modifier la destination",
    "name": "Nom",
    "description": "Notes",
    "latitude": "Latitude",
    "longitude": "Longitude",
    "save": "Enregistrer",
    "name_required": "Saisissez un nom pour cette destination.",
    "coordinates_invalid": "Saisissez une latitude et une longitude valides.",
    "parse_error": "Aucune coordonnée trouvée dans ce texte. Les liens courts doivent parfois être ouverts d'abord.",
    "gps_error": "Impossible de lire la position GPS actuelle.",
    "save_error": "Impossible d'enregistrer cette destination."
  },
  "it": {
    "title": "Destinazioni salvate",
    "tap_map": "Tocca la mappa per salvare una destinazione.",
    "use_current_location": "Usa posizione attuale",
    "add_manually": "Aggiungi manualmente",
    "paste_link": "Incolla un link Google Maps, URI geo: o coordinate",
    "read_link": "Leggi",
    "list_title": "Le tue destinazioni",
    "empty": "Nessuna destinazione salvata. Tocca la mappa, usa il GPS o incolla le coordinate.",
    "show": "Mostra sulla mappa",
    "edit": "Modifica",
    "delete": "Elimina",
    "delete_title": "Elimina destinazione",
    "confirm_delete": "Eliminare “{{1}}” dalle destinazioni salvate?",
    "cancel": "Annulla",
    "add_title": "Nuova destinazione",
    "edit_title": "Modifica destinazione",
    "name": "Nome",
    "description": "Note",
    "latitude": "Latitudine",
    "longitude": "Longitudine",
    "save": "Salva",
    "name_required": "Inserisci un nome per questa destinazione.",
    "coordinates_invalid": "Inserisci latitudine e longitudine valide.",
    "parse_error": "Non sono state trovate coordinate nel testo. I link brevi potrebbero dover essere aperti prima.",
    "gps_error": "Impossibile leggere la posizione GPS corrente.",
    "save_error": "Impossibile salvare la destinazione."
  },
  "pt": {
    "title": "Destinos guardados",
    "tap_map": "Toque no mapa para guardar um destino.",
    "use_current_location": "Usar localização atual",
    "add_manually": "Adicionar manualmente",
    "paste_link": "Cole um link do Google Maps, URI geo: ou coordenadas",
    "read_link": "Ler",
    "list_title": "Os seus destinos",
    "empty": "Ainda não há destinos guardados. Toque no mapa, use o GPS ou cole coordenadas.",
    "show": "Ver no mapa",
    "edit": "Editar",
    "delete": "Eliminar",
    "delete_title": "Eliminar destino",
    "confirm_delete": "Eliminar “{{1}}” dos seus destinos guardados?",
    "cancel": "Cancelar",
    "add_title": "Novo destino",
    "edit_title": "Editar destino",
    "name": "Nome",
    "description": "Notas",
    "latitude": "Latitude",
    "longitude": "Longitude",
    "save": "Guardar",
    "name_required": "Introduza um nome para este destino.",
    "coordinates_invalid": "Introduza latitude e longitude válidas.",
    "parse_error": "Não foram encontradas coordenadas nesse texto. Links curtos podem precisar ser abertos primeiro.",
    "gps_error": "Não foi possível obter a localização GPS atual.",
    "save_error": "Não foi possível guardar o destino."
  }
}


PORTABILITY_TRANSLATIONS = {
  "en": {
    "export_geojson": "Export GeoJSON",
    "import_geojson": "Import GeoJSON",
    "export_done": "Exported {{1}} destinations.",
    "import_done": "Imported {{1}} destinations.",
    "export_error": "Could not export destinations.",
    "import_error": "The file could not be imported. Check that it is valid GeoJSON with named points."
  },
  "es": {
    "export_geojson": "Exportar GeoJSON",
    "import_geojson": "Importar GeoJSON",
    "export_done": "Se exportaron {{1}} destinos.",
    "import_done": "Se importaron {{1}} destinos.",
    "export_error": "No se pudieron exportar los destinos.",
    "import_error": "No se pudo importar el archivo. Verificá que sea GeoJSON válido con puntos con nombre."
  },
  "de": {
    "export_geojson": "GeoJSON exportieren",
    "import_geojson": "GeoJSON importieren",
    "export_done": "{{1}} Ziele exportiert.",
    "import_done": "{{1}} Ziele importiert.",
    "export_error": "Ziele konnten nicht exportiert werden.",
    "import_error": "Die Datei konnte nicht importiert werden. Prüfe, ob sie gültiges GeoJSON mit benannten Punkten enthält."
  },
  "fr": {
    "export_geojson": "Exporter GeoJSON",
    "import_geojson": "Importer GeoJSON",
    "export_done": "{{1}} destinations exportées.",
    "import_done": "{{1}} destinations importées.",
    "export_error": "Impossible d'exporter les destinations.",
    "import_error": "Le fichier n'a pas pu être importé. Vérifiez qu'il s'agit d'un GeoJSON valide contenant des points nommés."
  },
  "it": {
    "export_geojson": "Esporta GeoJSON",
    "import_geojson": "Importa GeoJSON",
    "export_done": "{{1}} destinazioni esportate.",
    "import_done": "{{1}} destinazioni importate.",
    "export_error": "Impossibile esportare le destinazioni.",
    "import_error": "Impossibile importare il file. Verifica che sia GeoJSON valido con punti denominati."
  },
  "pt": {
    "export_geojson": "Exportar GeoJSON",
    "import_geojson": "Importar GeoJSON",
    "export_done": "{{1}} destinos exportados.",
    "import_done": "{{1}} destinos importados.",
    "export_error": "Não foi possível exportar os destinos.",
    "import_error": "Não foi possível importar o ficheiro. Verifique se é GeoJSON válido com pontos nomeados."
  }
}



IMPORT_DESCRIPTIONS = {
    "en": "Import GPX, TCX, KML, KMZ or FIT files",
    "es": "Importar archivos GPX, TCX, KML, KMZ o FIT",
    "de": "GPX-, TCX-, KML-, KMZ- oder FIT-Dateien importieren",
    "fr": "Importer des fichiers GPX, TCX, KML, KMZ ou FIT",
    "it": "Importare file GPX, TCX, KML, KMZ o FIT",
    "pt": "Importar ficheiros GPX, TCX, KML, KMZ ou FIT",
}


def install_import_descriptions() -> None:
    for lang, description in IMPORT_DESCRIPTIONS.items():
        path = UPSTREAM / "src" / "assets" / "i18n" / f"{lang}.68.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        tools = data.setdefault("tools", {})
        if tools.get("import_gpx_description") == description:
            continue
        tools["import_gpx_description"] = description
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Descripción de importación GPX/TCX/KML/KMZ/FIT actualizada: {lang}")


def replace_once(relative_path: str, before: str, after: str) -> None:
    path = UPSTREAM / relative_path
    if not path.is_file():
        raise SystemExit(f"Falta el archivo upstream esperado: {path}")

    content = path.read_text(encoding="utf-8")
    before_count = content.count(before)
    after_count = content.count(after)

    if before_count == 1 and after_count == 0:
        path.write_text(content.replace(before, after, 1), encoding="utf-8")
        print(f"Personalizado: {relative_path}")
        return

    if before_count == 0 and after_count == 1:
        print(f"Ya personalizado: {relative_path}")
        return

    raise SystemExit(
        f"Conflicto de personalización en {relative_path}: "
        f"texto original={before_count}, texto RastroX={after_count}. "
        "No se modificó el archivo."
    )



def replace_once_in(path: Path, before: str, after: str, expected: int = 1) -> None:
    if not path.is_file():
        raise SystemExit(f"Falta el archivo esperado: {path}")
    content = path.read_text(encoding="utf-8")
    before_count = content.count(before)
    after_count = content.count(after)
    if before_count == expected and after_count == 0:
        path.write_text(content.replace(before, after), encoding="utf-8")
        print(f"Adaptación local FIT: {path.relative_to(ROOT)}")
        return
    if before_count == 0 and after_count == expected:
        print(f"Adaptación FIT ya aplicada: {path.relative_to(ROOT)}")
        return
    raise SystemExit(
        f"Conflicto al adaptar FIT en {path}: "
        f"texto original={before_count}, texto RastroX={after_count}, esperado={expected}."
    )


def apply_fit_parser_browser_adaptation() -> None:
    if not (FIT_PARSER / "src" / "fit-parser.ts").is_file():
        raise SystemExit("Falta el submódulo completo upstream/fit-parser.")

    binary = FIT_PARSER / "src" / "binary.ts"
    replace_once_in(binary, "import { Buffer } from 'buffer'\n", "")
    replace_once_in(
        binary,
        "return Buffer.from(temp).toString('utf-8')",
        "return new TextDecoder('utf-8').decode(new Uint8Array(temp))",
    )
    replace_once_in(
        binary,
        """export function getArrayBuffer(buffer: ArrayBuffer | Buffer): ArrayBuffer {
  if (buffer instanceof ArrayBuffer) {
    return buffer
  }
  const ab = new ArrayBuffer(buffer.length)
  const view = new Uint8Array(ab)
  for (let i = 0; i < buffer.length; ++i) {
    view[i] = buffer[i]
  }
  return ab
}""",
        """export function getArrayBuffer(buffer: ArrayBuffer): ArrayBuffer {
  return buffer
}""",
    )

    parser = FIT_PARSER / "src" / "fit-parser.ts"
    replace_once_in(parser, "import type { Buffer } from 'buffer'\n", "")
    replace_once_in(parser, "ArrayBuffer | Buffer<ArrayBuffer>", "ArrayBuffer", expected=4)
    replace_once_in(
        parser,
        """const blob = content instanceof ArrayBuffer
      ? new Uint8Array(content)
      : new Uint8Array(content.buffer, content.byteOffset, content.byteLength)""",
        "const blob = new Uint8Array(content)",
        expected=2,
    )


def insert_before_once(relative_path: str, anchor: str, marker: str, insertion: str) -> None:
    path = UPSTREAM / relative_path
    if not path.is_file():
        raise SystemExit(f"Falta el archivo upstream esperado: {path}")

    current = path.read_text(encoding="utf-8")
    if marker in current:
        print(f"Ya insertado: {relative_path}")
        return

    count = current.count(anchor)
    if count != 1:
        raise SystemExit(
            f"No se pudo insertar el acceso RastroX en {relative_path}: "
            f"ancla encontrada {count} veces."
        )

    path.write_text(current.replace(anchor, insertion + anchor, 1), encoding="utf-8")
    print(f"Acceso RastroX agregado: {relative_path}")


def install_custom_files() -> None:
    if not CUSTOM_FILES.is_dir():
        return
    for source in CUSTOM_FILES.rglob("*"):
        if not source.is_file():
            continue
        relative = source.relative_to(CUSTOM_FILES)
        target = UPSTREAM / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        content = source.read_bytes()
        if target.is_file() and target.read_bytes() == content:
            continue
        target.write_bytes(content)
        print(f"Archivo RastroX instalado: {relative}")


def install_translations() -> None:
    for lang, base_texts in TRANSLATIONS.items():
        page_texts = {**base_texts, **PORTABILITY_TRANSLATIONS[lang]}
        path = UPSTREAM / "src" / "assets" / "i18n" / f"{lang}.68.json"
        if not path.is_file():
            raise SystemExit(f"No se encontró el archivo de idioma: {path}")
        data = json.loads(path.read_text(encoding="utf-8"))
        pages = data.setdefault("pages", {})
        existing = pages.get("rastrox_destinations") or {}
        for key, value in page_texts.items():
            if key in existing and existing[key] != value:
                raise SystemExit(
                    f"Conflicto de traducción en {lang}.68.json: {key}; "
                    "revisar pages.rastrox_destinations antes de continuar."
                )
        merged = {**existing, **page_texts}
        if merged != existing:
            pages["rastrox_destinations"] = merged
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"Traducciones RastroX instaladas/actualizadas: {lang}")


def main() -> None:
    if not (UPSTREAM / "package.json").is_file():
        raise SystemExit("No se encontró upstream/trailence-front; ejecutar bootstrap primero.")

    replace_once(
        "src/app/pages/home/home.page.html",
        """<app-header [title]="auth.email ? 'Trailence' : ''" [description]="i18n.texts.pages.home.hero.sub"></app-header>""",
        """<app-header [title]="auth.email ? 'RastroX' : ''" [description]="i18n.texts.pages.home.hero.sub"></app-header>""",
    )

    replace_once(
        "src/app/services/auth/auth.service.ts",
        "export const ANONYMOUS_USER = 'anonymous@trailence.org';",
        "export const ANONYMOUS_USER = 'rastrox-local@rastrox.invalid';",
    )

    replace_once(
        "src/app/services/auth/auth.service.ts",
        """      if (this._auth$.value === undefined) {
        logger.info('Not authenticated');
        this._auth$.next(null);
      }""",
        """      if (this._auth$.value === undefined) {
        if (this.platform.is('capacitor')) {
          logger.info('No saved session; starting RastroX local trial mode.');
          this.loginAnonymous().subscribe();
        } else {
          logger.info('Not authenticated');
          this._auth$.next(null);
        }
      }""",
    )

    apply_fit_parser_browser_adaptation()
    install_custom_files()

    # Store FIT sensor measurements in Trailence's local point DTO/model.
    replace_once("src/app/model/point-descriptor.ts",
                 "  speed?: number;\n",
                 "  speed?: number;\n  sportMetrics?: Record<string, unknown>;\n")
    replace_once("src/app/model/point-descriptor.ts",
                 "    speed: p.speed,\n",
                 "    speed: p.speed,\n    sportMetrics: p.sportMetrics ? {...p.sportMetrics} : undefined,\n")
    replace_once("src/app/model/point-descriptor.ts",
                 "    p1.speed === p2.speed;",
                 "    p1.speed === p2.speed &&\n    JSON.stringify(p1.sportMetrics ?? {}) === JSON.stringify(p2.sportMetrics ?? {});")
    replace_once("src/app/model/dto/point.ts",
                 "    s?: number;\n",
                 "    s?: number;\n    m?: Record<string, unknown>;\n")
    replace_once("src/app/model/point-dto-mapper.ts",
                 "      speed: this.toValue(dto.s, previous?.speed, SPEED_FACTOR),\n",
                 "      speed: this.toValue(dto.s, previous?.speed, SPEED_FACTOR),\n      sportMetrics: dto.m === undefined ? previous?.sportMetrics : dto.m,\n")
    replace_once("src/app/model/point-dto-mapper.ts",
                 "      s: point.speed === undefined ? undefined : Math.round(point.speed * SPEED_FACTOR),\n",
                 "      s: point.speed === undefined ? undefined : Math.round(point.speed * SPEED_FACTOR),\n      m: point.sportMetrics,\n")
    replace_once("src/app/model/point-dto-mapper.ts",
                 "    dto.s = this.diff(point.speed, previous.speed, SPEED_FACTOR)\n",
                 "    dto.s = this.diff(point.speed, previous.speed, SPEED_FACTOR)\n    if (JSON.stringify(point.sportMetrics ?? {}) !== JSON.stringify(previous.sportMetrics ?? {})) dto.m = point.sportMetrics ?? {}\n")

    # Store FIT activity/lap/zone/developer metadata in the local trail DTO.
    replace_once("src/app/model/dto/trail.ts",
                 "  publicationData?: {[key: string]: any};\n",
                 "  publicationData?: {[key: string]: any};\n  fitSummary?: Record<string, unknown>;\n")
    replace_once("src/app/model/trail.ts",
                 "  public publicationData?: {[key: string]: any};\n",
                 "  public publicationData?: {[key: string]: any};\n  public fitSummary?: Record<string, unknown>;\n")
    replace_once("src/app/model/trail.ts",
                 "    this.publicationData = dto.publicationData ?? undefined;\n",
                 "    this.publicationData = dto.publicationData ?? undefined;\n    this.fitSummary = dto.fitSummary as Record<string, unknown> | undefined;\n")
    replace_once("src/app/model/trail.ts",
                 "      publicationData: this.publicationData,\n",
                 "      publicationData: this.publicationData,\n      fitSummary: this.fitSummary,\n")

    # Preserve RastroX FIT-specific GPX extensions when importing/exporting tracks.
    replace_once("src/app/utils/formats/gpx-format-raw.ts",
                 "        const location = XmlUtils.getChildText(extensions, 'location');",
                 """        const fitSummaryNode = XmlUtils.getChild(extensions, 'fit_summary');
        if (fitSummaryNode?.textContent) {
          try {
            const value = JSON.parse(fitSummaryNode.textContent);
            if (value && typeof value === 'object' && !Array.isArray(value)) trailDto.fitSummary = value;
          } catch { /* Ignore malformed optional RastroX FIT metadata. */ }
        }
        const location = XmlUtils.getChildText(extensions, 'location');""")
    replace_once("src/app/utils/formats/gpx-format-raw.ts",
                 "    let heading = undefined;\n    let speed = undefined;",
                 "    let heading = undefined;\n    let speed = undefined;\n    let sportMetrics: Record<string, unknown> | undefined;")
    replace_once("src/app/utils/formats/gpx-format-raw.ts",
                 "        speed = speedNode ? TypeUtils.toFloat(speedNode.textContent) : undefined;\n      }",
                 """        speed = speedNode ? TypeUtils.toFloat(speedNode.textContent) : undefined;
        const fitMetricsNode = XmlUtils.getChild(extensions, 'fit_metrics');
        if (fitMetricsNode?.textContent) {
          try {
            const value = JSON.parse(fitMetricsNode.textContent);
            if (value && typeof value === 'object' && !Array.isArray(value)) sportMetrics = value;
          } catch { /* Ignore malformed optional RastroX point metrics. */ }
        }
      }""")
    replace_once("src/app/utils/formats/gpx-format-raw.ts",
                 "    return { pos: {lat, lng}, ele: elevation, time: time?.getTime(), posAccuracy: hdop, eleAccuracy: vdop, heading, speed };",
                 "    return { pos: {lat, lng}, ele: elevation, time: time?.getTime(), posAccuracy: hdop, eleAccuracy: vdop, heading, speed, sportMetrics };")
    replace_once("src/app/utils/formats/gpx-format.ts",
                 "photos.length > 0 || trail.activity?.length || trail.sourceType",
                 "photos.length > 0 || trail.activity?.length || trail.sourceType || trail.fitSummary")
    replace_once("src/app/utils/formats/gpx-format.ts",
                 """        if (trail.activity?.length) {
          gpx += '<ext:activity>' + XmlUtils.escapeHtml(trail.activity) + '</ext:activity>';
        }""",
                 """        if (trail.activity?.length) {
          gpx += '<ext:activity>' + XmlUtils.escapeHtml(trail.activity) + '</ext:activity>';
        }
        if (trail.fitSummary) {
          gpx += '<ext:fit_summary>' + XmlUtils.escapeHtml(JSON.stringify(trail.fitSummary)) + '</ext:fit_summary>';
        }""")
    replace_once("src/app/utils/formats/gpx-format.ts",
                 "    if (pt.heading !== undefined || pt.speed !== undefined) {",
                 "    if (pt.heading !== undefined || pt.speed !== undefined || pt.sportMetrics) {")
    replace_once("src/app/utils/formats/gpx-format.ts",
                 """      if (pt.speed) {
        gpx += '<ext:speed>' + pt.speed.toFixed(2) + '</ext:speed>';
      }""",
                 """      if (pt.speed) {
        gpx += '<ext:speed>' + pt.speed.toFixed(2) + '</ext:speed>';
      }
      if (pt.sportMetrics) {
        gpx += '<ext:fit_metrics>' + XmlUtils.escapeHtml(JSON.stringify(pt.sportMetrics)) + '</ext:fit_metrics>';
      }""")

    insert_before_once(
        "src/app/services/functions/import.ts",
        "import { GpxFormat, ImportedTrail } from '@trailence/utils/formats/gpx-format';",
        "import { FitFormat } from '@trailence/utils/formats/fit-format';",
        """import { FitFormat } from '@trailence/utils/formats/fit-format';
""",
    )

    insert_before_once(
        "src/app/services/functions/import.ts",
        "import { GpxFormat, ImportedTrail } from '@trailence/utils/formats/gpx-format';",
        "import { KmlFormat } from '@trailence/utils/formats/kml-format';",
        """import { KmlFormat } from '@trailence/utils/formats/kml-format';
""",
    )

    insert_before_once(
        "src/app/services/functions/import.ts",
        "import { GpxFormat, ImportedTrail } from '@trailence/utils/formats/gpx-format';",
        "import { TcxFormat } from '@trailence/utils/formats/tcx-format';",
        """import { TcxFormat } from '@trailence/utils/formats/tcx-format';
""",
    )

    replace_once(
        "src/app/services/functions/import.ts",
        """      {
        mime: 'application/gpx+xml',
        extensions: ['gpx']
      },
      {
        mime: 'application/zip',
""",
        """      {
        mime: 'application/gpx+xml',
        extensions: ['gpx']
      },
      {
        mime: 'application/vnd.garmin.tcx+xml',
        extensions: ['tcx']
      },
      {
        mime: 'application/vnd.google-earth.kml+xml',
        extensions: ['kml']
      },
      {
        mime: 'application/vnd.google-earth.kmz',
        extensions: ['kmz']
      },
      {
        mime: 'application/octet-stream',
        extensions: ['fit']
      },
      {
        mime: 'application/zip',
""",
    )

    replace_once(
        "src/app/services/functions/import.ts",
        "const gpxFiles = zip.filter((path, entry) => !entry.dir && entry.name.toLowerCase().endsWith('.gpx'));",
        """let gpxFiles = zip.filter((path, entry) => !entry.dir && /\\.(gpx|tcx|kml|fit)$/i.test(entry.name));
            if (filename.toLowerCase().endsWith('.kmz')) {
              const kmlFiles = gpxFiles.filter(entry => entry.name.toLowerCase().endsWith('.kml'));
              const mainKml = kmlFiles.find(entry => entry.name.toLowerCase().split('/').at(-1) === 'doc.kml') ?? kmlFiles[0];
              gpxFiles = mainKml ? [mainKml] : [];
            }
""",
    )

    replace_once(
        "src/app/services/functions/import.ts",
        """                  const r = importGpx(injector, arraybuffer, collection.getContentOwner(), collection.uuid, zip, TrailSourceType.FILE_IMPORT, filename + '/' + gpxFile.name, Date.now());
                  for (const rt of r) allDone.push(rt.allDone.catch(() => null)); // NOSONAR
                  void Promise.all(r.map(rt => rt.allDone)).then(() => { // NOSONAR
                    progress.subTitle = '' + (index + 1 + previousZipEntries + entryIndex + 1) + '/' + (nbFiles + zipEntries);
                    progress.addWorkDone(1);
                  });
                  return Promise.all(r.map(rt => rt.imported));""",
        """                  return convertFitIfNeeded(arraybuffer).then(importFile => {
                    const r = importGpx(injector, importFile, collection.getContentOwner(), collection.uuid, zip, TrailSourceType.FILE_IMPORT, filename + '/' + gpxFile.name, Date.now());
                    for (const rt of r) allDone.push(rt.allDone.catch(() => null)); // NOSONAR
                    void Promise.all(r.map(rt => rt.allDone)).then(() => { // NOSONAR
                      progress.subTitle = '' + (index + 1 + previousZipEntries + entryIndex + 1) + '/' + (nbFiles + zipEntries);
                      progress.addWorkDone(1);
                    });
                    return Promise.all(r.map(rt => rt.imported));
                  });""",
    )

    replace_once(
        "src/app/services/functions/import.ts",
        "      return Promise.all(importGpx(injector, file, collection.getContentOwner(), collection.uuid, undefined, TrailSourceType.FILE_IMPORT, filename, Date.now()).map(i => i.allDone))",
        "      return convertFitIfNeeded(file).then(importFile => Promise.all(importGpx(injector, importFile, collection.getContentOwner(), collection.uuid, undefined, TrailSourceType.FILE_IMPORT, filename, Date.now()).map(i => i.allDone)))",
    )

    insert_before_once(
        "src/app/services/functions/import.ts",
        "function importGpxTrail(",
        "async function convertFitIfNeeded",
        """async function convertFitIfNeeded(file: ArrayBuffer): Promise<ArrayBuffer> {
  return FitFormat.isFit(file) ? FitFormat.convertToGpx(file) : file;
}


""",
    )

    replace_once(
        "src/app/services/functions/import.ts",
        "    const imported = GpxFormat.importGpx(file, owner, collectionUuid, injector.get(PreferencesService), injector.get(OfflineMapService), injector.get(WorkerService), injector.get(TrackComputedDataCacheService), injector.get(NetworkService), sourceType, source, sourceDate);",
        "    const importFile = TcxFormat.isTcx(file) ? TcxFormat.convertToGpx(file) : KmlFormat.isKml(file) ? KmlFormat.convertToGpx(file) : file;\n    const imported = GpxFormat.importGpx(importFile, owner, collectionUuid, injector.get(PreferencesService), injector.get(OfflineMapService), injector.get(WorkerService), injector.get(TrackComputedDataCacheService), injector.get(NetworkService), sourceType, source, sourceDate);",
    )

    replace_once(
        "src/app/routes/parts/app.routes.ts",
        """  {
    path: 'stats',
    loadComponent: () => import('../../pages/stats/stats.page').then(m => m.StatsPage)
  },
];""",
        """  {
    path: 'stats',
    loadComponent: () => import('../../pages/stats/stats.page').then(m => m.StatsPage)
  },
  {
    path: 'rastrox-destinations',
    loadComponent: () => import('../../pages/rastrox-destinations/rastrox-destinations.page').then(m => m.RastroxDestinationsPage)
  },
];""",
    )

    insert_before_once(
        "src/app/components/header-user-menu/header-user-menu.component.html",
        """        <ion-item button (click)="router.navigateByUrl('/myaccount'); accountPopover.dismiss();" lines="full">""",
        """router.navigateByUrl('/rastrox-destinations')""",
        """        <ion-item button (click)="router.navigateByUrl('/rastrox-destinations'); accountPopover.dismiss();" lines="full">
          <ion-icon slot="start" name="location"></ion-icon>
          <ion-label>{{i18n.texts.pages.rastrox_destinations.title}}</ion-label>
        </ion-item>
""",
    )

    install_translations()
    install_import_descriptions()


if __name__ == "__main__":
    main()
