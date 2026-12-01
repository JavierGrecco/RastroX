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

    # Empty replacement means deterministic deletion (used for network imports).
    if after == "":
        if before_count == 1:
            path.write_text(content.replace(before, "", 1), encoding="utf-8")
            print(f"Personalizado: {relative_path}")
            return
        if before_count == 0:
            print(f"Ya personalizado: {relative_path}")
            return
        raise SystemExit(
            f"Conflicto de personalización en {relative_path}: "
            f"texto original={before_count}. No se modificó el archivo."
        )

    after_count = content.count(after)
    # Check the complete transformed text first: the new text can contain the
    # old substring (for example "speed" followed by the sportMetrics field).
    if after_count == 1:
        print(f"Ya personalizado: {relative_path}")
        return

    if before_count == 1 and after_count == 0:
        path.write_text(content.replace(before, after, 1), encoding="utf-8")
        print(f"Personalizado: {relative_path}")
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
    if after == "":
        if before_count == expected:
            path.write_text(content.replace(before, ""), encoding="utf-8")
            print(f"Adaptación local FIT: {path.relative_to(ROOT)}")
            return
        if before_count == 0:
            print(f"Adaptación FIT ya aplicada: {path.relative_to(ROOT)}")
            return
        raise SystemExit(
            f"Conflicto al adaptar FIT en {path}: texto original={before_count}, esperado={expected}."
        )
    after_count = content.count(after)
    if before_count == expected:
        path.write_text(content.replace(before, after), encoding="utf-8")
        print(f"Adaptación local FIT: {path.relative_to(ROOT)}")
        return
    if before_count == 0 and after_count >= expected:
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

    replace_once_in(binary, "FIT.types.fit_base_type", "FIT.types['fit_base_type']", expected=3)
    replace_once_in(binary, "FIT.types.local_device_type", "FIT.types['local_device_type']")
    replace_once_in(binary, "FIT.types.ble_device_type", "FIT.types['ble_device_type']")
    replace_once_in(binary, "FIT.types.antplus_device_type", "FIT.types['antplus_device_type']")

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


def replace_between_once(path: str, start_marker: str, end_marker: str, replacement: str, applied_marker: str) -> None:
    file_path = UPSTREAM / path
    if not file_path.is_file():
        raise SystemExit(f"Falta el archivo esperado: {file_path}")
    content = file_path.read_text(encoding="utf-8")
    start_count = content.count(start_marker)
    if end_marker == "__EOF__":
        if start_count == 1:
            start = content.index(start_marker)
            file_path.write_text(content[:start] + replacement, encoding="utf-8")
            print(f"Bloque local-only actualizado hasta EOF: {path}")
            return
    else:
        end_count = content.count(end_marker)
        if start_count == 1 and end_count == 1:
            start = content.index(start_marker)
            end = content.index(end_marker, start + len(start_marker))
            if end < start:
                raise SystemExit(f"Marcadores invertidos al personalizar {file_path}")
            file_path.write_text(content[:start] + replacement + content[end:], encoding="utf-8")
            print(f"Bloque local-only actualizado: {path}")
            return
    if start_count == 0 and applied_marker in content:
        print(f"Bloque local-only ya aplicado: {path}")
        return
    raise SystemExit(
        f"Conflicto al modificar bloque en {file_path}: "
        f"inicio={start_count}, fin={end_count}, marcador aplicado={applied_marker in content}."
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


ACTIVITY_TRANSLATIONS = {
    "en": {
        "motorcycling": "Motorcycling",
        "driving": "Driving",
        "four-wheel-drive": "4x4 off-road driving",
        "kayak": "Kayaking",
        "fishing": "Fishing",
    },
    "es": {
        "motorcycling": "Motociclismo",
        "driving": "Conducción",
        "four-wheel-drive": "Conducción 4x4",
        "kayak": "Kayak",
        "fishing": "Pesca",
    },
    "de": {
        "motorcycling": "Motorradfahren",
        "driving": "Autofahren",
        "four-wheel-drive": "Geländewagen 4x4",
        "kayak": "Kajak",
        "fishing": "Angeln",
    },
    "fr": {
        "motorcycling": "Moto",
        "driving": "Conduite automobile",
        "four-wheel-drive": "Conduite tout-terrain 4x4",
        "kayak": "Kayak",
        "fishing": "Pêche",
    },
    "it": {
        "motorcycling": "Motociclismo",
        "driving": "Guida in auto",
        "four-wheel-drive": "Fuoristrada 4x4",
        "kayak": "Kayak",
        "fishing": "Pesca",
    },
    "pt": {
        "motorcycling": "Motociclismo",
        "driving": "Condução automóvel",
        "four-wheel-drive": "Condução 4x4 fora de estrada",
        "kayak": "Caiaque",
        "fishing": "Pesca",
    },
}

ACTIVITY_GROUP_TRANSLATIONS = {
    "en": "Motorized",
    "es": "Motorizadas",
    "de": "Motorisiert",
    "fr": "Motorisés",
    "it": "Motorizzati",
    "pt": "Motorizados",
}

ROUTE_DIFFICULTY_TRANSLATIONS = {
    "en": {
        "title": "Route difficulty",
        "easy": "Easy",
        "moderate": "Moderate",
        "difficult": "Difficult",
        "very_difficult": "Very difficult",
        "not_assessed": "Not assessed",
        "ascent_per_km": "ascent/km",
        "max_uphill": "max uphill",
        "max_downhill": "max downhill",
        "partial_note": "Elevation data is incomplete; this estimate is based mainly on distance.",
        "advisory": "Indicative estimate from route length and elevation, not a safety rating.",
        "vehicle": "Slope alone cannot rate this drive. Road surface, track grade, access, obstacles and current condition are needed.",
        "water": "Land elevation does not describe water difficulty. Waterway class, flow, rapids, obstacles and portages are needed.",
        "technical": "Technical grade, snow, equipment and current conditions are not included in this estimate.",
        "missing_data": "There is not enough route data to assess difficulty.",
    },
    "es": {
        "title": "Dificultad del recorrido",
        "easy": "Fácil",
        "moderate": "Moderado",
        "difficult": "Difícil",
        "very_difficult": "Muy difícil",
        "not_assessed": "Sin evaluar",
        "ascent_per_km": "ascenso/km",
        "max_uphill": "máx. subida",
        "max_downhill": "máx. bajada",
        "partial_note": "Faltan datos de altitud; esta estimación se basa principalmente en la distancia.",
        "advisory": "Estimación orientativa basada en distancia y desnivel; no es una calificación de seguridad.",
        "vehicle": "La pendiente por sí sola no permite evaluar una salida en vehículo. Faltan superficie, tipo y estado del camino, accesos y obstáculos.",
        "water": "El desnivel terrestre no describe la dificultad en el agua. Se necesitan tipo de curso de agua, caudal, rápidos, obstáculos y portajes.",
        "technical": "Esta estimación no contempla grado técnico, nieve, equipamiento ni condiciones actuales.",
        "missing_data": "No hay suficientes datos del recorrido para evaluar su dificultad.",
    },
    "de": {
        "title": "Routenschwierigkeit",
        "easy": "Leicht",
        "moderate": "Mittel",
        "difficult": "Schwierig",
        "very_difficult": "Sehr schwierig",
        "not_assessed": "Nicht bewertet",
        "ascent_per_km": "Anstieg/km",
        "max_uphill": "max. Anstieg",
        "max_downhill": "max. Gefälle",
        "partial_note": "Höhendaten sind unvollständig; die Schätzung basiert hauptsächlich auf der Entfernung.",
        "advisory": "Unverbindliche Schätzung aus Strecke und Höhenmetern, keine Sicherheitsbewertung.",
        "vehicle": "Die Steigung allein bewertet keine Fahrt. Untergrund, Wegklasse, Zufahrt, Hindernisse und aktueller Zustand fehlen.",
        "water": "Landhöhe beschreibt keine Schwierigkeit auf dem Wasser. Gewässertyp, Strömung, Stromschnellen, Hindernisse und Umtragestellen fehlen.",
        "technical": "Technischer Schwierigkeitsgrad, Schnee, Ausrüstung und aktuelle Bedingungen sind nicht berücksichtigt.",
        "missing_data": "Es liegen nicht genügend Routendaten für eine Bewertung vor.",
    },
    "fr": {
        "title": "Difficulté du parcours",
        "easy": "Facile",
        "moderate": "Modéré",
        "difficult": "Difficile",
        "very_difficult": "Très difficile",
        "not_assessed": "Non évalué",
        "ascent_per_km": "montée/km",
        "max_uphill": "montée max.",
        "max_downhill": "descente max.",
        "partial_note": "Les données d’altitude sont incomplètes ; l’estimation repose surtout sur la distance.",
        "advisory": "Estimation indicative basée sur la distance et le dénivelé, pas une évaluation de sécurité.",
        "vehicle": "La pente seule ne permet pas d’évaluer un trajet motorisé. Il faut connaître le revêtement, le type et l’état du chemin, les accès et les obstacles.",
        "water": "Le relief terrestre ne décrit pas la difficulté sur l’eau. Il faut connaître le cours d’eau, le débit, les rapides, les obstacles et les portages.",
        "technical": "Le niveau technique, la neige, l’équipement et les conditions actuelles ne sont pas pris en compte.",
        "missing_data": "Les données du parcours sont insuffisantes pour évaluer sa difficulté.",
    },
    "it": {
        "title": "Difficoltà del percorso",
        "easy": "Facile",
        "moderate": "Moderata",
        "difficult": "Difficile",
        "very_difficult": "Molto difficile",
        "not_assessed": "Non valutata",
        "ascent_per_km": "salita/km",
        "max_uphill": "salita max.",
        "max_downhill": "discesa max.",
        "partial_note": "I dati altimetrici sono incompleti; la stima si basa soprattutto sulla distanza.",
        "advisory": "Stima indicativa basata su distanza e dislivello, non è una valutazione di sicurezza.",
        "vehicle": "La sola pendenza non valuta un percorso motorizzato. Servono fondo, tipo e stato della strada, accessi e ostacoli.",
        "water": "Il dislivello terrestre non descrive la difficoltà in acqua. Servono tipo di corso d’acqua, portata, rapide, ostacoli e trasbordi.",
        "technical": "Grado tecnico, neve, attrezzatura e condizioni attuali non sono inclusi nella stima.",
        "missing_data": "I dati del percorso non sono sufficienti per valutarne la difficoltà.",
    },
    "pt": {
        "title": "Dificuldade do percurso",
        "easy": "Fácil",
        "moderate": "Moderado",
        "difficult": "Difícil",
        "very_difficult": "Muito difícil",
        "not_assessed": "Não avaliado",
        "ascent_per_km": "subida/km",
        "max_uphill": "subida máx.",
        "max_downhill": "descida máx.",
        "partial_note": "Os dados de altitude estão incompletos; a estimativa baseia-se sobretudo na distância.",
        "advisory": "Estimativa indicativa baseada na distância e no desnível, não é uma avaliação de segurança.",
        "vehicle": "A inclinação, por si só, não avalia um percurso motorizado. São necessários piso, tipo e estado do caminho, acessos e obstáculos.",
        "water": "O desnível terrestre não descreve a dificuldade na água. São necessários tipo de curso de água, caudal, rápidos, obstáculos e portagens.",
        "technical": "O grau técnico, neve, equipamento e condições atuais não estão incluídos nesta estimativa.",
        "missing_data": "Não existem dados suficientes do percurso para avaliar a dificuldade.",
    },
}


def install_activity_and_difficulty_translations() -> None:
    for lang in ("en", "es", "de", "fr", "it", "pt"):
        path = UPSTREAM / "src" / "assets" / "i18n" / f"{lang}.68.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        activity = data.setdefault("activity", {})
        groups = data.setdefault("activities_groups", {})
        pages = data.setdefault("pages", {})
        difficulty = pages.setdefault("rastrox_route_difficulty", {})

        for key, value in ACTIVITY_TRANSLATIONS[lang].items():
            if key in activity and activity[key] != value:
                raise SystemExit(f"Conflicto de traducción de actividad en {lang}: {key}")
            activity[key] = value

        group_label = ACTIVITY_GROUP_TRANSLATIONS[lang]
        if "motorized" in groups and groups["motorized"] != group_label:
            raise SystemExit(f"Conflicto de grupo de actividad en {lang}: motorized")
        groups["motorized"] = group_label

        for key, value in ROUTE_DIFFICULTY_TRANSLATIONS[lang].items():
            if key in difficulty and difficulty[key] != value:
                raise SystemExit(f"Conflicto de traducción de dificultad en {lang}: {key}")
            difficulty[key] = value

        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Traducciones de actividades y dificultad instaladas: {lang}")


DESTINATION_CATEGORY_TRANSLATIONS = {
    "en": {
        "category": "Place type",
        "category_general": "General place",
        "category_waterfall": "Waterfall",
        "category_fishing": "Fishing spot",
        "category_boat_access": "Boat access",
        "category_trailhead": "Trailhead",
        "category_viewpoint": "Viewpoint",
        "category_camp": "Camp / campsite",
        "category_water_source": "Water source",
        "fishing_details_title": "Fishing notes",
        "fishing_species": "Species",
        "fishing_bait": "Bait / lure",
        "fishing_conditions": "Water, weather and bite notes",
        "record_visit": "Record visit",
        "fishing_visits": "Visits",
        "fishing_visit_title": "Record fishing visit",
        "visit_date": "Date and time",
        "fishing_water_level": "Water level",
        "fishing_catch_count": "Number of catches",
        "fishing_largest_catch": "Largest catch (cm)",
        "fishing_visit_notes": "Visit notes",
        "save_visit": "Save visit",
        "visit_invalid": "Check the date, catch count and catch size.",
        "visit_saved": "Fishing visit saved locally.",
    },
    "es": {
        "category": "Tipo de lugar",
        "category_general": "Lugar general",
        "category_waterfall": "Salto o cascada",
        "category_fishing": "Punto de pesca",
        "category_boat_access": "Acceso para embarcación",
        "category_trailhead": "Inicio de sendero",
        "category_viewpoint": "Mirador",
        "category_camp": "Campamento",
        "category_water_source": "Agua / arroyo",
        "fishing_details_title": "Datos del punto de pesca",
        "fishing_species": "Especies",
        "fishing_bait": "Carnada / señuelo",
        "fishing_conditions": "Agua, clima y notas del pique",
        "record_visit": "Registrar visita",
        "fishing_visits": "Visitas",
        "fishing_visit_title": "Registrar salida de pesca",
        "visit_date": "Fecha y hora",
        "fishing_water_level": "Nivel del agua",
        "fishing_catch_count": "Cantidad de capturas",
        "fishing_largest_catch": "Mayor captura (cm)",
        "fishing_visit_notes": "Notas de la salida",
        "save_visit": "Guardar visita",
        "visit_invalid": "Revisá la fecha, la cantidad y el tamaño de las capturas.",
        "visit_saved": "Visita de pesca guardada en el dispositivo.",
    },
    "de": {
        "category": "Ortstyp",
        "category_general": "Allgemeiner Ort",
        "category_waterfall": "Wasserfall",
        "category_fishing": "Angelplatz",
        "category_boat_access": "Bootszugang",
        "category_trailhead": "Wanderstart",
        "category_viewpoint": "Aussichtspunkt",
        "category_camp": "Campingplatz",
        "category_water_source": "Wasserquelle",
        "fishing_details_title": "Angelnotizen",
        "fishing_species": "Fischarten",
        "fishing_bait": "Köder",
        "fishing_conditions": "Wasser, Wetter und Fangnotizen",
        "record_visit": "Besuch erfassen",
        "fishing_visits": "Besuche",
        "fishing_visit_title": "Angelbesuch erfassen",
        "visit_date": "Datum und Uhrzeit",
        "fishing_water_level": "Wasserstand",
        "fishing_catch_count": "Anzahl der Fänge",
        "fishing_largest_catch": "Größter Fang (cm)",
        "fishing_visit_notes": "Notizen zum Besuch",
        "save_visit": "Besuch speichern",
        "visit_invalid": "Prüfe Datum, Fanganzahl und Fanggröße.",
        "visit_saved": "Angelbesuch lokal gespeichert.",
    },
    "fr": {
        "category": "Type de lieu",
        "category_general": "Lieu général",
        "category_waterfall": "Cascade",
        "category_fishing": "Spot de pêche",
        "category_boat_access": "Accès bateau",
        "category_trailhead": "Départ de sentier",
        "category_viewpoint": "Point de vue",
        "category_camp": "Camping",
        "category_water_source": "Point d’eau",
        "fishing_details_title": "Notes de pêche",
        "fishing_species": "Espèces",
        "fishing_bait": "Appât / leurre",
        "fishing_conditions": "Eau, météo et notes de pêche",
        "record_visit": "Enregistrer une visite",
        "fishing_visits": "Visites",
        "fishing_visit_title": "Enregistrer une sortie de pêche",
        "visit_date": "Date et heure",
        "fishing_water_level": "Niveau de l’eau",
        "fishing_catch_count": "Nombre de prises",
        "fishing_largest_catch": "Plus grosse prise (cm)",
        "fishing_visit_notes": "Notes de la sortie",
        "save_visit": "Enregistrer la visite",
        "visit_invalid": "Vérifiez la date, le nombre et la taille des prises.",
        "visit_saved": "Sortie de pêche enregistrée localement.",
    },
    "it": {
        "category": "Tipo di luogo",
        "category_general": "Luogo generico",
        "category_waterfall": "Cascata",
        "category_fishing": "Punto di pesca",
        "category_boat_access": "Accesso per barca",
        "category_trailhead": "Inizio sentiero",
        "category_viewpoint": "Belvedere",
        "category_camp": "Campeggio",
        "category_water_source": "Fonte d’acqua",
        "fishing_details_title": "Note di pesca",
        "fishing_species": "Specie",
        "fishing_bait": "Esche / artificiali",
        "fishing_conditions": "Acqua, meteo e note sulle catture",
        "record_visit": "Registra visita",
        "fishing_visits": "Visite",
        "fishing_visit_title": "Registra uscita di pesca",
        "visit_date": "Data e ora",
        "fishing_water_level": "Livello dell’acqua",
        "fishing_catch_count": "Numero di catture",
        "fishing_largest_catch": "Cattura più grande (cm)",
        "fishing_visit_notes": "Note della visita",
        "save_visit": "Salva visita",
        "visit_invalid": "Controlla data, numero e dimensione delle catture.",
        "visit_saved": "Uscita di pesca salvata localmente.",
    },
    "pt": {
        "category": "Tipo de local",
        "category_general": "Local geral",
        "category_waterfall": "Cachoeira",
        "category_fishing": "Ponto de pesca",
        "category_boat_access": "Acesso para embarcação",
        "category_trailhead": "Início de trilha",
        "category_viewpoint": "Miradouro",
        "category_camp": "Acampamento",
        "category_water_source": "Fonte de água",
        "fishing_details_title": "Notas de pesca",
        "fishing_species": "Espécies",
        "fishing_bait": "Isca / artificial",
        "fishing_conditions": "Água, clima e notas das capturas",
        "record_visit": "Registar visita",
        "fishing_visits": "Visitas",
        "fishing_visit_title": "Registar saída de pesca",
        "visit_date": "Data e hora",
        "fishing_water_level": "Nível da água",
        "fishing_catch_count": "Número de capturas",
        "fishing_largest_catch": "Maior captura (cm)",
        "fishing_visit_notes": "Notas da saída",
        "save_visit": "Guardar visita",
        "visit_invalid": "Verifique a data, a quantidade e o tamanho das capturas.",
        "visit_saved": "Saída de pesca guardada localmente.",
    },
}


def install_destination_category_translations() -> None:
    for lang, additions in DESTINATION_CATEGORY_TRANSLATIONS.items():
        path = UPSTREAM / "src" / "assets" / "i18n" / f"{lang}.68.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        page = data.setdefault("pages", {}).setdefault("rastrox_destinations", {})
        for key, value in additions.items():
            if key in page and page[key] != value:
                raise SystemExit(f"Conflicto de traducción de destino en {lang}: {key}")
            page[key] = value
        path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Traducciones de categorías de destinos instaladas: {lang}")


LATAM_SPANISH_REPLACEMENTS = {
    "Haz clic en Permitir de esta fuente": "Selecciona Permitir de esta fuente",
    "Haz clic en Instalar": "Selecciona Instalar",
    "Haz clic en Más detalles en el centro de la pantalla": "Selecciona Más detalles en el centro de la pantalla",
    "Se ha producido un error; vuelve atrás e inténtalo de nuevo": "Ocurrió un error; regresa e inténtalo de nuevo",
    "Introduce un correo electrónico válido": "Ingresa un correo electrónico válido",
    "Introduce tus datos": "Ingresa tus datos",
    "Introduce una dirección de correo electrónico válida": "Ingresa una dirección de correo electrónico válida",
    "Haz clic para seleccionar": "Selecciona una actividad",
    "Desplázate por el mapa hasta la zona donde quieres buscar rutas y luego haz clic en «Buscar en esta zona».": "Mueve el mapa hasta la zona donde quieres buscar rutas y después selecciona «Buscar en esta zona».",
    "Amplía el mapa y haz clic en «Buscar en esta zona», o haz clic directamente en las burbujas para ver las rutas disponibles.": "Acerca el mapa y selecciona «Buscar en esta zona», o selecciona directamente las burbujas para ver las rutas disponibles.",
    "Para comparar esta ruta con otra, abre el menú de la otra ruta y haz clic en «Comparar con esta ruta».": "Para comparar esta ruta con otra, abre el menú de la otra ruta y selecciona «Comparar con esta ruta».",
    "Puedes añadir los mapas de thunderforest.com si tienes una cuenta con ellos (hay disponible una cuenta gratuita). Para ello, introduce tu clave de API a continuación": "Puedes añadir los mapas de Thunderforest si tienes una cuenta (hay disponible una cuenta gratuita). Para ello, ingresa tu clave de API a continuación.",
    "Aplicación móvil": "Aplicación para celular",
    "Termina con información práctica si es pertinente: aparcamiento, puntos de agua disponibles, etc.": "Termina con información práctica si corresponde: estacionamiento, puntos de agua disponibles, etc.",
    "Introduce una dirección de correo electrónico": "Ingresa una dirección de correo electrónico",
    "Introduce al menos una dirección de correo electrónico": "Ingresa al menos una dirección de correo electrónico",
}


def normalize_latam_spanish(value):
    """Normalize the Spanish UI's most region-specific wording without touching other locales."""
    if isinstance(value, dict):
        return {key: normalize_latam_spanish(item) for key, item in value.items()}
    if isinstance(value, list):
        return [normalize_latam_spanish(item) for item in value]
    if isinstance(value, str):
        for source, replacement in LATAM_SPANISH_REPLACEMENTS.items():
            value = value.replace(source, replacement)
    return value


def install_translations() -> None:
    for lang, base_texts in TRANSLATIONS.items():
        page_texts = {**base_texts, **PORTABILITY_TRANSLATIONS[lang]}
        path = UPSTREAM / "src" / "assets" / "i18n" / f"{lang}.68.json"
        if not path.is_file():
            raise SystemExit(f"No se encontró el archivo de idioma: {path}")
        data = json.loads(path.read_text(encoding="utf-8"))
        original = json.dumps(data, ensure_ascii=False, sort_keys=True)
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
        if lang == "es":
            data = normalize_latam_spanish(data)
        if json.dumps(data, ensure_ascii=False, sort_keys=True) != original:
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"Traducciones RastroX instaladas/actualizadas: {lang}")


def install_external_route_metadata() -> None:
    """Preserve public-track provenance and source metadata in local GPX imports."""
    gpx_raw_path = UPSTREAM / "src" / "app" / "utils" / "formats" / "gpx-format-raw.ts"
    replace_once(
        "src/app/model/dto/trail.ts",
        "  fitSummary?: Record<string, unknown>;\n",
        "  fitSummary?: Record<string, unknown>;\n  externalMetadata?: { provider?: string; creator?: string; author?: string; activityLabel?: string; difficulty?: string; technicalDifficulty?: string; physicalDifficulty?: string; publishedDistance?: string; publishedAscent?: string; publishedDescent?: string; publishedDuration?: string; license?: string; keywords?: string[]; sourceUrl?: string; };\n",
    )
    replace_once(
        "src/app/model/trail.ts",
        "  public fitSummary?: Record<string, unknown>;\n",
        "  public fitSummary?: Record<string, unknown>;\n  public externalMetadata?: TrailDto['externalMetadata'];\n",
    )
    replace_once(
        "src/app/model/trail.ts",
        "    this.fitSummary = dto.fitSummary as Record<string, unknown> | undefined;\n",
        "    this.fitSummary = dto.fitSummary as Record<string, unknown> | undefined;\n    this.externalMetadata = dto.externalMetadata ?? undefined;\n",
    )
    replace_once(
        "src/app/model/trail.ts",
        "      fitSummary: this.fitSummary,\n",
        "      fitSummary: this.fitSummary,\n      externalMetadata: this.externalMetadata,\n",
    )

    insert_before_once(
        "src/app/utils/formats/gpx-format-raw.ts",
        "export interface ImportedTrackRaw {",
        "function findGpxMetadataText",
        """function findGpxMetadataText(parent: Element | null | undefined, names: string[]): string | undefined {
  if (!parent) return undefined;
  const wanted = new Set(names.map(name => name.toLowerCase()));
  for (const element of Array.from(parent.getElementsByTagName('*'))) {
    const localName = (element.localName || element.nodeName.split(':').at(-1) || '').toLowerCase();
    if (!wanted.has(localName)) continue;
    const value = element.textContent?.trim();
    if (value) return value.slice(0, 500);
  }
  return undefined;
}

function findGpxMetadataField(parents: (Element | null | undefined)[], names: string[]): string | undefined {
  for (const parent of parents) {
    const value = findGpxMetadataText(parent, names);
    if (value) return value;
  }
  return undefined;
}

function mapImportedGpxActivity(label: string | undefined): TrailActivity | undefined {
  if (!label) return undefined;
  const value = label.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();
  if (/trail.?running/.test(value)) return TrailActivity.TRAIL_RUNNING;
  if (/hiking|trekking|senderismo|caminata/.test(value)) return TrailActivity.HIKING;
  if (/walking|walk|paseo/.test(value)) return TrailActivity.WALKING;
  if (/running|carrera/.test(value)) return TrailActivity.RUNNING;
  if (/mountain.?bik|mtb|bicicleta de montana/.test(value)) return TrailActivity.MOUNTAIN_BIKING;
  if (/gravel/.test(value)) return TrailActivity.GRAVEL_BIKING;
  if (/road.?bik|cycling|ciclismo|ciclotur/.test(value)) return TrailActivity.ROAD_BIKING;
  if (/kayak/.test(value)) return TrailActivity.KAYAK;
  if (/canoe|canoa/.test(value)) return TrailActivity.CANOE;
  if (/fish|pesca/.test(value)) return TrailActivity.FISHING;
  if (/4x4|four.?wheel/.test(value)) return TrailActivity.FOUR_WHEEL_DRIVE;
  if (/motorcycle|motorbike|motocicl|moto/.test(value)) return TrailActivity.MOTORCYCLING;
  if (/driving|car|conduccion|automovil/.test(value)) return TrailActivity.DRIVING;
  return undefined;
}

function hasExternalRouteMetadata(value: Record<string, unknown>): boolean {
  return Object.values(value).some(item => Array.isArray(item) ? item.length > 0 : !!item);
}

""",
    )

    insert_before_once(
        "src/app/utils/formats/gpx-format-raw.ts",
        "    for (const trk of XmlUtils.getChildren(doc.documentElement, 'trk')) {",
        "const firstTrack = XmlUtils.getChildren",
        """    const firstTrack = XmlUtils.getChildren(doc.documentElement, 'trk')[0];
    const metadataExtensions = metadata ? XmlUtils.getChild(metadata, 'extensions') : undefined;
    const firstTrackExtensions = firstTrack ? XmlUtils.getChild(firstTrack, 'extensions') : undefined;
    const activityLabel = firstTrack ? (XmlUtils.getChildText(firstTrack, 'type') ?? undefined) : undefined;
    const metadataLink = metadata ? XmlUtils.getChild(metadata, 'link') : undefined;
    const sourceUrl = metadataLink?.getAttribute('href') ?? undefined;
    if (sourceUrl) trailDto.sourceUrl = sourceUrl.slice(0, 2000);
    if (!trailDto.activity && activityLabel) trailDto.activity = mapImportedGpxActivity(activityLabel);

    const authorNode = metadata ? XmlUtils.getChild(metadata, 'author') : undefined;
    const copyrightNode = metadata ? XmlUtils.getChild(metadata, 'copyright') : undefined;
    const author = findGpxMetadataText(authorNode, ['name']) ??
      (authorNode?.textContent?.trim() || undefined) ??
      (copyrightNode?.getAttribute('author') ?? undefined);
    const externalMetadata: NonNullable<TrailDto['externalMetadata']> = {
      provider: /wikiloc/i.test(creator ?? '') || /wikiloc/i.test(sourceUrl ?? '') ? 'Wikiloc' : undefined,
      creator: creator?.slice(0, 120),
      author: author?.slice(0, 200),
      activityLabel: activityLabel?.slice(0, 120),
      difficulty: findGpxMetadataField([metadataExtensions, metadata, firstTrackExtensions], ['difficulty', 'difficultylevel', 'difficulty_level', 'grade']),
      technicalDifficulty: findGpxMetadataField([metadataExtensions, metadata, firstTrackExtensions], ['technicaldifficulty', 'technical_difficulty', 'technicalgrade']),
      physicalDifficulty: findGpxMetadataField([metadataExtensions, metadata, firstTrackExtensions], ['physicaldifficulty', 'physical_difficulty', 'physicalgrade']),
      publishedDistance: findGpxMetadataField([metadataExtensions, metadata, firstTrackExtensions], ['publisheddistance', 'published_distance', 'distance']),
      publishedAscent: findGpxMetadataField([metadataExtensions, metadata, firstTrackExtensions], ['publishedascent', 'published_ascent', 'ascent', 'uphill']),
      publishedDescent: findGpxMetadataField([metadataExtensions, metadata, firstTrackExtensions], ['publisheddescent', 'published_descent', 'descent', 'downhill']),
      publishedDuration: findGpxMetadataField([metadataExtensions, metadata, firstTrackExtensions], ['publishedduration', 'published_duration', 'duration']),
      license: findGpxMetadataField([copyrightNode, metadataExtensions, metadata], ['license']),
      keywords: findGpxMetadataField([metadata, metadataExtensions], ['keywords'])?.split(/[;,]/).map(value => value.trim()).filter(Boolean).slice(0, 50),
      sourceUrl,
    };
    if (hasExternalRouteMetadata(externalMetadata)) trailDto.externalMetadata = externalMetadata;

""",
    )

    gpx_raw_content = gpx_raw_path.read_text(encoding="utf-8")
    if "const externalMetadataNode = XmlUtils.getChild(extensions, 'external_metadata');" in gpx_raw_content:
        print("Ya personalizado: importación GPX de metadatos externos")
    else:
        replace_once(
            "src/app/utils/formats/gpx-format-raw.ts",
            "        const location = XmlUtils.getChildText(extensions, 'location');",
            """        const externalMetadataNode = XmlUtils.getChild(extensions, 'external_metadata');
        if (externalMetadataNode?.textContent) {
          try {
            const value = JSON.parse(externalMetadataNode.textContent);
            if (value && typeof value === 'object' && !Array.isArray(value)) {
              trailDto.externalMetadata = value as TrailDto['externalMetadata'];
            }
          } catch { /* Ignore malformed optional source metadata. */ }
        }
        const location = XmlUtils.getChildText(extensions, 'location');""",
        )

    replace_once(
        "src/app/utils/formats/gpx-format.ts",
        "photos.length > 0 || trail.activity?.length || trail.sourceType || trail.fitSummary",
        "photos.length > 0 || trail.activity?.length || trail.sourceType || trail.fitSummary || trail.externalMetadata",
    )
    replace_once(
        "src/app/utils/formats/gpx-format.ts",
        """        if (trail.fitSummary) {
          gpx += '<ext:fit_summary>' + XmlUtils.escapeHtml(JSON.stringify(trail.fitSummary)) + '</ext:fit_summary>';
        }""",
        """        if (trail.fitSummary) {
          gpx += '<ext:fit_summary>' + XmlUtils.escapeHtml(JSON.stringify(trail.fitSummary)) + '</ext:fit_summary>';
        }
        if (trail.externalMetadata) {
          gpx += '<ext:external_metadata>' + XmlUtils.escapeHtml(JSON.stringify(trail.externalMetadata)) + '</ext:external_metadata>';
        }""",
    )

    map_component_path = UPSTREAM / "src" / "app" / "components" / "map" / "map.component.ts"
    map_component_content = map_component_path.read_text(encoding="utf-8")
    if "import { RastroxTripPlannerTool }" in map_component_content:
        print("Ya personalizadas: herramientas Wikiloc y planificador en el mapa")
    else:
        replace_once(
            "src/app/components/map/map.component.ts",
            "import { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\n",
            "import { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\nimport { RastroxWikilocImportTool } from './tools/rastrox-wikiloc-import-tool';\nimport { RastroxTripPlannerTool } from './tools/rastrox-trip-planner-tool';\nimport { RastroxTripSettingsTool } from './tools/rastrox-trip-settings-tool';\n",
        )
        replace_once(
            "src/app/components/map/map.component.ts",
            "new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext())",
            "new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext()),\n      new RastroxWikilocImportTool().toMenuItem(() => this.getToolContext()),\n      new RastroxTripPlannerTool().toMenuItem(() => this.getToolContext()),\n      new RastroxTripSettingsTool().toMenuItem(() => this.getToolContext())",
        )

    replace_once(
        "src/app/components/trail/trail.component.ts",
        "import { RastroxRouteDifficultyComponent } from './rastrox-route-difficulty.component';",
        "import { RastroxRouteDifficultyComponent } from './rastrox-route-difficulty.component';\nimport { RastroxExternalRouteInfoComponent } from './rastrox-external-route-info.component';",
    )
    replace_once(
        "src/app/components/trail/trail.component.ts",
        "        RastroxRouteDifficultyComponent,\n",
        "        RastroxRouteDifficultyComponent,\n        RastroxExternalRouteInfoComponent,\n",
    )
    replace_once(
        "src/app/components/trail/trail.component.html",
        """          @if (trail1 && !trail2 && trail1.activity && tracks[0]) {
            <app-rastrox-route-difficulty [track]="tracks[0]" [activity]="trail1.activity"></app-rastrox-route-difficulty>
          }""",
        """          @if (trail1 && !trail2 && trail1.activity && tracks[0]) {
            <app-rastrox-route-difficulty [track]="tracks[0]" [activity]="trail1.activity"></app-rastrox-route-difficulty>
          }
          @if (trail1 && !trail2 && trail1.externalMetadata) {
            <app-rastrox-external-route-info [trail]="trail1"></app-rastrox-external-route-info>
          }""",
    )


def install_geographic_route_location() -> None:
    """Turn Trailence's searchable location field into a locality/province/country tuple."""
    replace_once(
        "src/app/components/location-popup/location-popup.component.ts",
        "  location!: string;\n",
        "  location!: string;\n  locality = '';\n  province = '';\n  country = '';\n",
    )
    replace_once(
        "src/app/components/location-popup/location-popup.component.ts",
        """  ngOnInit(): void {
    this.location = this.trail.location;
    this.networkSubscription = this.networkService.server$.subscribe(ping => {""",
        """  ngOnInit(): void {
    this.setLocation(this.trail.location);
    this.networkSubscription = this.networkService.server$.subscribe(ping => {""",
    )
    replace_once(
        "src/app/components/location-popup/location-popup.component.ts",
        """  save(): void {
    const value = this.location.trim();
    if (value !== this.trail.location) {""",
        """  setLocation(value: string): void {
    this.location = value;
    const parts = value.split(/[·,]/).map(part => part.trim()).filter(Boolean);
    if (parts.length >= 3) {
      this.locality = parts.slice(0, -2).join(', ');
      this.province = parts[parts.length - 2];
      this.country = parts[parts.length - 1];
    } else if (parts.length === 2) {
      this.locality = parts[0];
      this.province = parts[1];
      this.country = '';
    } else {
      this.locality = parts[0] ?? '';
      this.province = '';
      this.country = '';
    }
  }

  save(): void {
    const value = [this.locality, this.province, this.country]
      .map(part => part.trim())
      .filter(Boolean)
      .join(' · ') || this.location.trim();
    if (value !== this.trail.location) {""",
    )
    replace_once(
        "src/app/components/location-popup/location-popup.component.html",
        """  <ion-input
    name="location"
    fill="outline"
    label="{{i18n.texts.pages.location_popup.location}}"
    label-placement="floating"
    [(ngModel)]="location"
    [maxlength]="100"
    [counter]="true"
  ></ion-input>""",
        """  <div class="rastrox-geography-fields">
    <ion-input
      name="locality"
      fill="outline"
      label="Localidad / paraje"
      label-placement="floating"
      [(ngModel)]="locality"
      [maxlength]="100"
    ></ion-input>
    <ion-input
      name="province"
      fill="outline"
      label="Provincia / estado"
      label-placement="floating"
      [(ngModel)]="province"
      [maxlength]="100"
    ></ion-input>
    <ion-input
      name="country"
      fill="outline"
      label="País"
      label-placement="floating"
      [(ngModel)]="country"
      [maxlength]="100"
    ></ion-input>
  </div>
  <p class="rastrox-geography-hint">La búsqueda de recorridos reconoce cualquiera de estos nombres. Se guardan juntos como Localidad · Provincia · País.</p>""",
    )
    replace_once(
        "src/app/components/location-popup/location-popup.component.html",
        "(click)=" + '"location = place; $event.stopPropagation(); $event.preventDefault();"' + ">",
        "(click)=" + '"setLocation(place); $event.stopPropagation(); $event.preventDefault();"' + ">",
    )
    replace_once(
        "src/app/components/location-popup/location-popup.component.scss",
        """app-box-title {
  margin-top: 5px;
}""",
        """.rastrox-geography-fields {
  display: grid;
  grid-template-columns: 1fr;
  gap: 8px;
  margin-bottom: 8px;
}

.rastrox-geography-hint {
  margin: 2px 0 10px;
  color: var(--ion-color-medium);
  font-size: 12px;
}

app-box-title {
  margin-top: 5px;
}""",
    )
def main() -> None:
    if not (UPSTREAM / "package.json").is_file():
        raise SystemExit("No se encontró upstream/trailence-front; ejecutar bootstrap primero.")

    # Keep the visible product identity consistent; internal Trailence service names
    # and package namespaces remain unchanged.
    replace_once(
        "src/index.html",
        "<title>Trailence</title>",
        "<title>RastroX</title>",
    )
    replace_once(
        "src/index.html",
        "<div>Trailence</div>",
        "<div>RastroX</div>",
    )
    replace_once(
        "src/manifest.webmanifest",
        '"name": "Trailence",',
        '"name": "RastroX",',
    )
    replace_once(
        "src/manifest.webmanifest",
        '"short_name": "Trailence",',
        '"short_name": "RastroX",',
    )
    replace_once(
        "src/app/components/menus/global-menu/menu.component.html",
        "<span>Trailence</span>",
        "<span>RastroX</span>",
    )
    replace_once(
        "src/app/components/menus/global-menu/menu.component.html",
        ">Trailence {{versionName}}</div>",
        ">RastroX {{versionName}}</div>",
    )

    replace_once(
        "src/app/pages/home/home.page.html",
        """<app-header [title]="auth.email ? 'Trailence' : ''" [description]="i18n.texts.pages.home.hero.sub"></app-header>""",
        """<app-header [title]="auth.email ? 'RastroX' : ''" [description]="i18n.texts.pages.home.hero.sub"></app-header>""",
    )
    replace_once(
        "src/app/pages/home/home.page.html",
        "              Trailence\n            </div>",
        "              RastroX\n            </div>",
    )
    replace_once(
        "src/app/pages/home/home.page.html",
        "© {{year}} Trailence",
        "© {{year}} RastroX",
    )
    replace_once(
        "src/app/pages/home/home.page.html",
        "https://github.com/trailence/trailence-front",
        "https://github.com/JavierGrecco/RastroX",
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
        logger.info('No saved session; starting RastroX local-only mode.');
        this.loginAnonymous().subscribe();
      }""",
    )

    # Expand activity types while keeping Trailence's activity picker, filters and labels.
    replace_once(
        "src/app/model/dto/trail-activity.ts",
        "  CANOE = 'canoe',\n  VIA_FERRATA = 'via-ferrata',",
        "  CANOE = 'canoe',\n  KAYAK = 'kayak',\n  FISHING = 'fishing',\n  MOTORCYCLING = 'motorcycling',\n  DRIVING = 'driving',\n  FOUR_WHEEL_DRIVE = 'four-wheel-drive',\n  VIA_FERRATA = 'via-ferrata',",
    )
    replace_once(
        "src/app/model/dto/trail-activity.ts",
        "  WATER = 'water',\n  OTHERS = 'others',",
        "  WATER = 'water',\n  MOTORIZED = 'motorized',\n  OTHERS = 'others',",
    )
    replace_once(
        "src/app/model/dto/trail-activity.ts",
        "      TrailActivity.CANOE,\n      TrailActivity.BOAT,",
        "      TrailActivity.CANOE,\n      TrailActivity.KAYAK,\n      TrailActivity.BOAT,\n      TrailActivity.FISHING,",
    )
    replace_once(
        "src/app/model/dto/trail-activity.ts",
        """  }, {
    key: TrailActivityGroup.OTHERS,
    activities: [""",
        """  }, {
    key: TrailActivityGroup.MOTORIZED,
    activities: [
      TrailActivity.MOTORCYCLING,
      TrailActivity.DRIVING,
      TrailActivity.FOUR_WHEEL_DRIVE,
    ]
  }, {
    key: TrailActivityGroup.OTHERS,
    activities: [""",
    )
    replace_once(
        "src/app/model/dto/trail-activity.ts",
        "    case TrailActivity.CANOE: return 'kayak';",
        "    case TrailActivity.CANOE: return 'kayak';\n    case TrailActivity.KAYAK: return 'kayak';\n    case TrailActivity.FISHING: return 'water';\n    case TrailActivity.MOTORCYCLING: return 'bicycle';\n    case TrailActivity.DRIVING: return 'car';\n    case TrailActivity.FOUR_WHEEL_DRIVE: return 'car';",
    )
    replace_once(
        "src/app/model/dto/trail-activity.ts",
        "    case TrailActivityGroup.WATER: return 'water';",
        "    case TrailActivityGroup.WATER: return 'water';\n    case TrailActivityGroup.MOTORIZED: return 'car';",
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
    gpx_raw_path = UPSTREAM / "src" / "app" / "utils" / "formats" / "gpx-format-raw.ts"
    gpx_raw_content = gpx_raw_path.read_text(encoding="utf-8")
    if "const fitSummaryNode = XmlUtils.getChild(extensions, 'fit_summary');" in gpx_raw_content:
        print("Ya personalizado: importación GPX de resúmenes FIT")
    else:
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
    path: 'rastrox',
    loadComponent: () => import('../../pages/rastrox/rastrox.page').then(m => m.RastroxHubPage)
  },
  {
    path: 'rastrox-trips',
    loadComponent: () => import('../../pages/rastrox-trips/rastrox-trips.page').then(m => m.RastroxTripsPage)
  },
  {
    path: 'rastrox-settings',
    loadComponent: () => import('../../pages/rastrox-settings/rastrox-settings.page').then(m => m.RastroxSettingsPage)
  },
  {
    path: 'rastrox-destinations',
    loadComponent: () => import('../../pages/rastrox-destinations/rastrox-destinations.page').then(m => m.RastroxDestinationsPage)
  },
];""",
    )

    replace_once(
        "src/app/routes/parts/app.routes.ts",
        "export const appDefaultAuthRoute = 'trails/collection/my_trails';",
        "export const appDefaultAuthRoute = 'rastrox';",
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

    insert_before_once(
        "src/app/components/header-user-menu/header-user-menu.component.html",
        """        <ion-item button (click)="router.navigateByUrl('/rastrox-destinations'); accountPopover.dismiss();" lines="full">""",
        """router.navigateByUrl('/rastrox')""",
        """        <ion-item button (click)="router.navigateByUrl('/rastrox'); accountPopover.dismiss();" lines="full">
          <ion-icon slot="start" name="compass"></ion-icon>
          <ion-label>Inicio de RastroX</ion-label>
        </ion-item>
""",
    )

    insert_before_once(
        "src/app/components/header-user-menu/header-user-menu.component.html",
        """        <ion-item button (click)="router.navigateByUrl('/myaccount'); accountPopover.dismiss();" lines="full">""",
        """router.navigateByUrl('/rastrox-settings')""",
        """        <ion-item button (click)="router.navigateByUrl('/rastrox-settings'); accountPopover.dismiss();" lines="full">
          <ion-icon slot="start" name="settings"></ion-icon>
          <ion-label>Configuración y privacidad</ion-label>
        </ion-item>
""",
    )

    # RastroX is local-only: no connectivity probes, API calls or remote tile downloads.
    replace_once(
        "src/app/services/network/network.service.ts",
        "import { INetworkService, PingResponse, sameOsmDataVersions } from './network.interface';",
        "import { INetworkService, PingResponse } from './network.interface';",
    )
    replace_once(
        "src/app/services/network/network.service.ts",
        "import { HttpClientService } from '../http/http-client.service';\n",
        "",
    )
    replace_once(
        "src/app/services/network/network.service.ts",
        "import { HttpMethod, TrailenceHttpRequest } from '../http/http-request';\n",
        "",
    )
    replace_once(
        "src/app/services/network/network.service.ts",
        "import { environment } from '@env/environment';\n",
        "",
    )
    replace_once(
        "src/app/services/network/network.service.ts",
        "import { HttpService } from '../http/http.service';\n",
        "",
    )
    replace_once(
        "src/app/services/network/network.service.ts",
        "  private destroyed = false;\n",
        "",
    )
    replace_once(
        "src/app/services/network/network.service.ts",
        """  constructor(private readonly http: HttpClientService, httpService: HttpService) {
    this._server$ = new BehaviorSubject<PingResponse | null>(null);
    this._internet$ = new BehaviorSubject<boolean>(false);
    this.updateStatus(true);
    globalThis.addEventListener('online', () => this.updateStatus(false));
    globalThis.addEventListener('offline', () => this.updateStatus(false));
    if ((globalThis as any).navigator.connection) {
      (globalThis as any).navigator.connection.addEventListener('change', () => this.updateStatus(false));
    }
    this._server$.subscribe(connected => logger.info('Server reachable', connected));
    this._internet$.subscribe(connected => logger.info('Network connection', connected));
    httpService.addResponseInterceptor(response => {
      if (response.status === 0 && response.request.url.startsWith(environment.apiBaseUrl)) {
        if (this._server$.value) {
          this._server$.next(null);
          this.checkServerConnection(++this.count, 1);
        }
      }
      return response;
    });
  }""",
        """  constructor() {
    this._server$ = new BehaviorSubject<PingResponse | null>(null);
    this._internet$ = new BehaviorSubject<boolean>(false);
    logger.info('RastroX local-only mode: network probes and server APIs are disabled.');
    this._server$.next(null);
    this._internet$.next(false);
  }""",
    )
    replace_once(
        "src/app/services/network/network.service.ts",
        """  ngOnDestroy(): void {
    this.destroyed = true;
  }""",
        """  ngOnDestroy(): void {
    // No polling, timers or online listeners are registered in local-only mode.
  }""",
    )
    replace_between_once(
        "src/app/services/network/network.service.ts",
        "  private count = 0;",
        "\n\n}",
        "  // Network status intentionally remains false; RastroX does not contact remote servers.\n",
        "Network status intentionally remains false",
    )

    # Local file import only. Do not offer URL import or post-import source/elevation lookups.
    replace_once(
        "src/app/services/functions/import.ts",
        """export async function openImportTrailsDialog(injector: Injector, collection: TrailCollection) {
  if (!injector.get(FetchSourceService).canImportFromUrl) {
    openImportTrailsFileDialog(injector, collection);
    return;
  }
  const module = await import('../../components/import-popup/import-popup.component');
  const modal = await injector.get(ModalController).create({
    component: module.ImportPopupComponent,
    componentProps: {
      collection,
    },
    backdropDismiss: true,
  });
  await modal.present();
}""",
        """export async function openImportTrailsDialog(injector: Injector, collection: TrailCollection) {
  openImportTrailsFileDialog(injector, collection);
}""",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        """export function finishImport(injector: Injector, imported: {trailUuid: string, tags: string[][], source?: string}[], collection: TrailCollection): Promise<any> {
  if (imported.length === 0) return Promise.resolve(true);
  return importTags(injector, imported, collection)
  .then(() => importFromSources(injector, imported))
  .then(() => proposeElevationDownload(injector, imported, collection));
}""",
        """export function finishImport(injector: Injector, imported: {trailUuid: string, tags: string[][], source?: string}[], collection: TrailCollection): Promise<any> {
  if (imported.length === 0) return Promise.resolve(true);
  return importTags(injector, imported, collection);
}""",
    )

    # Allow interactive OpenStreetMap tiles in the current viewport only.
    # The public OSM tile server forbids bulk downloads and offline tile packs.
    replace_once(
        "src/app/services/map/map-tiles-layer-offline.ts",
        "      img.crossOrigin = 'anonymous';\n",
        "",
    )

    # Disable downloading new offline-map tiles; only already-cached local tiles remain available.
    replace_once(
        "src/app/services/map/map-layers.service.ts",
        "import { from, Observable } from 'rxjs';",
        "import { Observable } from 'rxjs';",
    )
    replace_once(
        "src/app/services/map/map-layers.service.ts",
        "import { HttpService } from '../http/http.service';\n",
        "",
    )
    replace_once(
        "src/app/services/map/map-layers.service.ts",
        "import { HttpClient } from '@angular/common/http';\n",
        "",
    )
    replace_once(
        "src/app/services/map/map-layers.service.ts",
        """public getBlob(layer: MapLayer, url: string): Observable<Blob> {
    switch (layer.downloadType) {
      case 'native':
        return this.injector.get(HttpService).getBlob(url);
      case 'angular':
        return this.injector.get(HttpClient).get(url, {responseType: 'blob'});
      case 'fetch':
        return from(fetch(url).then(r => r.blob()));
    }
  }""",
        """public getBlob(_layer: MapLayer, _url: string): Observable<Blob> {
    return new Observable(subscriber => {
      subscriber.error(new Error('RastroX local-only mode: downloading new map tiles is disabled.'));
    });
  }""",
    )

    # Block every external fetch and remote API in the browser, even if an upstream feature is re-enabled later.
    replace_once(
        "src/main.ts",
        "import { provideHttpClient, withXhr } from '@angular/common/http';",
        "import { HttpInterceptorFn, provideHttpClient, withInterceptors, withXhr } from '@angular/common/http';\nimport { Observable } from 'rxjs';",
    )
    insert_before_once(
        "src/main.ts",
        "const logger = getLogger('main');",
        "const RASTROX_LOCAL_ONLY_MESSAGE =",
        """const RASTROX_LOCAL_ONLY_MESSAGE = 'RastroX local-only mode blocked a network request.';
function isAllowedLocalRequest(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl, globalThis.location.href);
    const apiPath = url.pathname === '/api' || url.pathname.startsWith('/api/');
    const localAsset = url.origin === globalThis.location.origin && !apiPath;
    // One visible OSM raster tile per request; no arbitrary host, API or bulk download.
    const osmViewportTile = url.origin === 'https://tile.openstreetmap.org' &&
      new RegExp('^/[0-9]+/[0-9]+/[0-9]+[.]png
    return localAsset || osmViewportTile;
  } catch {
    return false;
  }
}

const originalFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!isAllowedLocalRequest(rawUrl)) {
    return Promise.reject(new TypeError(RASTROX_LOCAL_ONLY_MESSAGE));
  }
  return originalFetch(input, init);
};

const rastroxLocalOnlyInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isAllowedLocalRequest(request.url)) {
    return new Observable(subscriber => subscriber.error(new Error(RASTROX_LOCAL_ONLY_MESSAGE)));
  }
  return next(request);
};

if (globalThis.navigator.serviceWorker) {
  void globalThis.navigator.serviceWorker.getRegistrations()
    .then(registrations => Promise.all(registrations.map(registration => registration.unregister())));
}

""",
    )
    replace_once(
        "src/main.ts",
        "provideHttpClient(withXhr()),",
        "provideHttpClient(withXhr(), withInterceptors([rastroxLocalOnlyInterceptor])),",
    )
    replace_once(
        "src/main.ts",
        "enabled: environment.serviceWorker,",
        "enabled: false,",
    )

    # Native Capacitor HTTP bypasses browser interceptors, so block HTTP(S) requests before CapacitorHttp.request.
    replace_once(
        "capacitor/services/http/http-client.service.ts",
        """    return new Observable(subscriber => {
      const headers = {...request.headers};""",
        """    return new Observable(subscriber => {
      let requestUrl: URL;
      try {
        requestUrl = new URL(request.url, window.location.href);
      } catch (error) {
        subscriber.next(this.toErrorResponse(request, error));
        subscriber.complete();
        return;
      }
      if (requestUrl.protocol === 'http:' || requestUrl.protocol === 'https:') {
        subscriber.next(this.toErrorResponse(request, new Error('RastroX local-only mode blocks network requests.')));
        subscriber.complete();
        return;
      }
      const headers = {...request.headers};""",
    )

    # Add a strict Content Security Policy as a second line of defense for images, sockets, frames and styles.
    insert_before_once(
        "src/index.html",
        "  <meta charset=\"utf-8\"/>",
        "http-equiv=\"Content-Security-Policy\"",
        """  <meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; base-uri 'self'; connect-src 'self' https://tile.openstreetmap.org data: blob:; img-src 'self' https://tile.openstreetmap.org data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'; worker-src 'self' blob:; media-src 'self' data: blob:; object-src 'none'; frame-src 'none'; form-action 'self'"/>
""",
    )

    # Remove the unused post-import remote source metadata and elevation lookup workflows entirely.
    replace_between_once(
        "src/app/services/functions/import.ts",
        "function importFromSources(",
        "__EOF__",
        "// Remote source metadata and server elevation enrichment are intentionally disabled in RastroX.\n",
        "Remote source metadata and server elevation enrichment are intentionally disabled",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { combineLatest, firstValueFrom, of, switchMap } from 'rxjs';",
        "import { firstValueFrom } from 'rxjs';",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { ModalController, AlertController } from '@ionic/angular';",
        "import { ModalController } from '@ionic/angular';",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { FetchSourceService } from '../fetch-source/fetch-source.service';\n",
        "",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { firstTimeout } from '@trailence/utils/rxjs/first-timeout';\n",
        "",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { Trail } from '@trailence/model/trail';\n",
        "",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { Track } from '@trailence/model/track';\n",
        "",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { GeoService } from '../geolocation/geo.service';\n",
        "",
    )

    # Local persistence remains enabled, but no store is ever polled or synchronized with a server.
    replace_once(
        "src/app/services/database/store/store.service.ts",
        "const AUTO_UPDATE_FROM_SERVER_EVERY = 30 * 60 * 1000;\n",
        "",
    )
    replace_once(
        "src/app/services/database/store/store.service.ts",
        """    // launch update from server every AUTO_UPDATE_FROM_SERVER_EVERY
    injector.get(NgZone).runOutsideAngular(() => {
      setInterval(() => {
        logger.info('trigger updates from server interval');
        for (const store of this._stores.value) {
          store.syncFromServer();
        }
      }, AUTO_UPDATE_FROM_SERVER_EVERY);
    });

""",
        "",
    )
    replace_once(
        "src/app/services/database/store/store.service.ts",
        """  public syncNow(): void {
    this.storeInterface.syncNowRequestedAt = Date.now();
    this.storeInterface.syncPaused = 0;
    for (const s of this._stores.value) {
      s.resetErrors();
      s.lastSync = 0;
      if (s.syncTimeout) clearTimeout(s.syncTimeout);
      s.syncTimeout = undefined;
      s.syncTimeoutDate = 0;
      s.syncFromServer();
    }
  }""",
        """  public syncNow(): void {
    logger.info('RastroX local-only mode: remote store synchronization is disabled.');
  }""",
    )
    replace_once(
        "src/app/services/database/store/store.service.ts",
        """  public triggerStoreSync(name: string): void {
    const store = this._stores.value.find(s => s.name === name);
    if (store) {
      store.lastSync = 0;
      store.syncAgain = true;
      store.fireSyncStatus();
    }
  }""",
        """  public triggerStoreSync(name: string): void {
    logger.info('RastroX local-only mode: ignored remote sync trigger', name);
  }""",
    )

    # Keep INTERNET permission for the user-confirmed, fixed-host native trip bridge.
    # Remove flavor overlays that explicitly strip the permission. Generic WebView
    # networking, HTTP clients, map downloads and background synchronization stay blocked.
    from rastrox_android_network import update_android_manifest
    for manifest_path in [
        "android/app/src/main/AndroidManifest.xml",
        "android/environments/fdroid/app/src/main/AndroidManifest.xml",
        "android/environments/playstore/app/src/main/AndroidManifest.xml",
        "android/environments/appgallery/app/src/main/AndroidManifest.xml",
    ]:
        manifest = UPSTREAM / manifest_path
        if manifest.is_file():
            changed = update_android_manifest(manifest)
            if changed:
                print(f"Permiso INTERNET acotado al puente nativo: {manifest_path}")

    # Identify visible map tile requests as RastroX, as required by the public tile provider.
    main_activity_path = UPSTREAM / "android" / "app" / "src" / "main" / "java" / "org" / "trailence" / "MainActivity.java"
    main_activity_content = main_activity_path.read_text(encoding="utf-8")
    map_user_agent_marker = "RastroX/1.0 (+https://github.com/JavierGrecco/RastroX)"
    if map_user_agent_marker in main_activity_content:
        print("Ya personalizado: User-Agent de teselas en MainActivity.java")
    else:
        replace_once(
            "android/app/src/main/java/org/trailence/MainActivity.java",
            "    super.onCreate(savedInstanceState);\n    WebView.setWebContentsDebuggingEnabled(true);",
            "    super.onCreate(savedInstanceState);\n    WebView webView = this.getBridge().getWebView();\n    String userAgent = webView.getSettings().getUserAgentString();\n    if (userAgent != null && !userAgent.contains(\"RastroX/\")) {\n      webView.getSettings().setUserAgentString(userAgent + \" RastroX/1.0 (+https://github.com/JavierGrecco/RastroX)\");\n    }\n    WebView.setWebContentsDebuggingEnabled(true);",
        )

    # Register the embedded BRouter runtime and the explicit, allowlisted trip-planning API bridge.
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        """import org.trailence.storage.LocalFilesPlugin;
""",
        """import org.trailence.storage.LocalFilesPlugin;
import org.trailence.routing.RastroxBRouterPlugin;
import org.trailence.routing.RastroxTripPlugin;
""",
    )
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        """    registerPlugin(CameraPlugin.class);
""",
        """    registerPlugin(CameraPlugin.class);
    registerPlugin(RastroxBRouterPlugin.class);
    registerPlugin(RastroxTripPlugin.class);
""",
    )

    # Import offline map packs from user-provided local ZIP files into the existing tile cache.
    insert_before_once(
        "src/app/services/map/offline-map.service.ts",
        "  public save(layer: MapLayer, crs: L.CRS, tileLayer: L.TileLayer, toDownload: Map<number, L.Point[]>): void {",
        "public async importTileBatch",
        """  public async importTileBatch(
    layerName: string,
    tiles: {z: number, x: number, y: number, blob: Blob}[],
  ): Promise<number> {
    if (tiles.length === 0) return 0;
    const table = this.tilesTables.get(layerName);
    if (!table) throw new Error('Unknown offline map layer: ' + layerName);

    const keys = tiles.map(tile => '' + tile.z + '_' + tile.y + '_' + tile.x);
    const existing = await firstValueFrom(table.metadata.getByKeys$(keys));
    const existingKeys = new Set(existing.map(metadata => metadata.key));
    const fresh = tiles.filter(tile => !existingKeys.has('' + tile.z + '_' + tile.y + '_' + tile.x));
    if (fresh.length === 0) return 0;

    const date = Date.now();
    const metadata: TileMetadata[] = fresh.map(tile => ({
      key: '' + tile.z + '_' + tile.y + '_' + tile.x,
      size: tile.blob.size,
      date,
    }));
    const blobs: BlobDto[] = fresh.map(tile => ({
      key: '' + tile.z + '_' + tile.y + '_' + tile.x,
      blob: tile.blob,
    }));
    await firstValueFrom(table.setMany$(metadata, blobs));
    return fresh.length;
  }

""",
    )

    replace_once(
        "src/app/components/map/map.component.ts",
        "import { DownloadMapTool } from './tools/download-map-tool';\n",
        "import { RastroxOfflineMapsTool } from './tools/rastrox-offline-maps-tool';\nimport { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\n",
    )
    replace_once(
        "src/app/components/map/map.component.ts",
        "new DownloadMapTool(this.downloadMapTrail).toMenuItem(() => this.getToolContext())",
        "new RastroxOfflineMapsTool().toMenuItem(() => this.getToolContext()),\n      new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext())",
    )

    # Store imported offline map tiles in the same local cache used by Leaflet.
    insert_before_once(
        "src/app/services/map/offline-map.service.ts",
        "  public save(layer: MapLayer, crs: L.CRS, tileLayer: L.TileLayer, toDownload: Map<number, L.Point[]>): void {",
        "public async importTileBatch",
        """  public async importTileBatch(
    layerName: string,
    tiles: {z: number, x: number, y: number, blob: Blob}[],
  ): Promise<number> {
    if (tiles.length === 0) return 0;
    const table = this.tilesTables.get(layerName);
    if (!table) throw new Error('Unknown offline map layer: ' + layerName);

    const keys = tiles.map(tile => '' + tile.z + '_' + tile.y + '_' + tile.x);
    const existing = await firstValueFrom(table.metadata.getByKeys$(keys));
    const existingKeys = new Set(existing.map(metadata => metadata.key));
    const fresh = tiles.filter(tile => !existingKeys.has('' + tile.z + '_' + tile.y + '_' + tile.x));
    if (fresh.length === 0) return 0;

    const date = Date.now();
    const metadata: TileMetadata[] = fresh.map(tile => ({
      key: '' + tile.z + '_' + tile.y + '_' + tile.x,
      size: tile.blob.size,
      date,
    }));
    const blobs: BlobDto[] = fresh.map(tile => ({
      key: '' + tile.z + '_' + tile.y + '_' + tile.x,
      blob: tile.blob,
    }));
    await firstValueFrom(table.setMany$(metadata, blobs));
    return fresh.length;
  }

""",
    )

    replace_once(
        "src/app/components/map/map.component.ts",
        "import { DownloadMapTool } from './tools/download-map-tool';\n",
        "import { RastroxOfflineMapsTool } from './tools/rastrox-offline-maps-tool';\nimport { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\n",
    )
    replace_once(
        "src/app/components/map/map.component.ts",
        "new DownloadMapTool(this.downloadMapTrail).toMenuItem(() => this.getToolContext())",
        "new RastroxOfflineMapsTool().toMenuItem(() => this.getToolContext()),\n      new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext())",
    )

    replace_once(
        "src/app/components/trail/trail.component.ts",
        "import { TrackOsmStatsComponent } from './osm-stats/track-osm-stats.component';",
        "import { TrackOsmStatsComponent } from './osm-stats/track-osm-stats.component';\nimport { RastroxRouteDifficultyComponent } from './rastrox-route-difficulty.component';",
    )
    replace_once(
        "src/app/components/trail/trail.component.ts",
        "        TrackOsmStatsComponent,\n",
        "        TrackOsmStatsComponent,\n        RastroxRouteDifficultyComponent,\n",
    )
    trail_page = UPSTREAM / "src" / "app" / "components" / "trail" / "trail.component.html"
    trail_page_content = trail_page.read_text(encoding="utf-8")
    if "<app-rastrox-route-difficulty " in trail_page_content:
        print("Ya personalizado: src/app/components/trail/trail.component.html")
    else:
        replace_once(
            "src/app/components/trail/trail.component.html",
            """          </div>
          @if (trail1 && !trail2) {
            <div class="trail-dates">""",
            """          </div>
          @if (trail1 && !trail2 && trail1.activity && tracks[0]) {
            <app-rastrox-route-difficulty [track]="tracks[0]" [activity]="trail1.activity"></app-rastrox-route-difficulty>
          }
          @if (trail1 && !trail2) {
            <div class="trail-dates">""",
        )

    install_translations()
    install_activity_and_difficulty_translations()
    install_destination_category_translations()
    install_import_descriptions()
    install_external_route_metadata()

    # Register the persistent native guidance service and the shared map controls.
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        "import org.trailence.routing.RastroxTripPlugin;\n",
        "import org.trailence.routing.RastroxTripPlugin;\nimport org.trailence.routing.RastroxNavigationPlugin;\n",
    )
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        "    registerPlugin(RastroxTripPlugin.class);\n",
        "    registerPlugin(RastroxTripPlugin.class);\n    registerPlugin(RastroxNavigationPlugin.class);\n",
    )
    replace_once(
        "android/app/src/main/AndroidManifest.xml",
        """      <service
        android:name="org.trailence.geolocation.BackgroundGeolocationService"
""",
        """      <service
        android:name="org.trailence.routing.RastroxNavigationService"
        android:enabled="true"
        android:exported="false"
        android:foregroundServiceType="location" />
      <service
        android:name="org.trailence.geolocation.BackgroundGeolocationService"
""",
    )

    map_component_path = UPSTREAM / "src" / "app" / "components" / "map" / "map.component.ts"
    map_component_content = map_component_path.read_text(encoding="utf-8")
    if "import { RastroxNavigationTool }" in map_component_content:
        print("Ya personalizada: herramienta de navegación global en el mapa")
    else:
        replace_once(
            "src/app/components/map/map.component.ts",
            "import { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\n",
            "import { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\nimport { RastroxNavigationTool } from './tools/rastrox-navigation-tool';\nimport { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';\n",
        )
        replace_once(
            "src/app/components/map/map.component.ts",
            "    this.mapLayersService.applyDarkMap(this.injector.get(ElementRef).nativeElement);",
            "    this.mapLayersService.applyDarkMap(this.injector.get(ElementRef).nativeElement);\n    this.whenVisible.subscribe(this.injector.get(RastroxNavigationService).status$, () => this.refreshTools(), true);",
        )
        replace_once(
            "src/app/components/map/map.component.ts",
            "new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext())",
            "new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext()),\n      new RastroxNavigationTool().toMenuItem(() => this.getToolContext())",
        )

    # Spanish UI defaults to Latin American Spanish; Android speech remains es-419.
    replace_once(
        "src/app/services/i18n/available-locales.ts",
        "displayName: 'Español',",
        "displayName: 'Español (Latinoamérica)',",
    )
    replace_once(
        "src/app/services/i18n/available-locales.ts",
        "export const DEFAULT_LOCALE_KEY: LocaleKey = 'en';",
        "export const DEFAULT_LOCALE_KEY: LocaleKey = 'es';",
    )
    replace_once(
        "src/app/services/i18n/available-locales.ts",
        """  lang = lang.toLowerCase();
  if (Object.keys(AvailableLocales).includes(lang)) return lang as LocaleKey;""",
        """  lang = lang.toLowerCase().replace('_', '-');
  if (lang === 'es-419' || lang.startsWith('es-')) return 'es';
  if (lang.startsWith('pt-')) return 'pt';
  if (Object.keys(AvailableLocales).includes(lang)) return lang as LocaleKey;""",
    )

    # Use Latin American Spanish as the default regardless of the Android/browser locale.
    # An explicit ?lang= URL parameter remains available for deliberate testing/overrides.
    replace_once(
        "src/app/services/preferences/preferences.service.ts",
        """    s = globalThis.navigator.language;
    if (s) {
      if (s.length > 2) s = s.substring(0, 2);
      s = s.toLowerCase();
      if (Object.keys(defaultPreferences).includes(s)) {
        return s as LocaleKey;
      }
    }
    for (s in globalThis.navigator.languages) {
      if (s.length > 2) s = s.substring(0, 2);
      s = s.toLowerCase();
      if (Object.keys(defaultPreferences).includes(s)) {
        return s as LocaleKey;
      }
    }
    return DEFAULT_LOCALE_KEY;""",
        "    return DEFAULT_LOCALE_KEY;",
    )

    # All GPS activity recordings start the same local voice companion. When the
    # recording follows an imported trail, the exact track is passed for turn cues.
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "import { RotateMode } from '@trailence/components/map/map-state';",
        "import { RotateMode } from '@trailence/components/map/map-state';\nimport { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';",
    )
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "    private readonly networkService: NetworkService,",
        "    private readonly networkService: NetworkService,\n    private readonly rastroxNavigation: RastroxNavigationService,",
    )
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "      this.geolocation.watchPosition(this.i18n.texts.trace_recorder.notif_message, this._geolocationListener);\n      void this.screenLockService.set(true);",
        "      this.geolocation.watchPosition(this.i18n.texts.trace_recorder.notif_message, this._geolocationListener);\n      this.startVoiceGuidanceForRecording(recording);\n      void this.screenLockService.set(true);",
    )
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "  private newPositionReceived(position: PointDto, recording: Recording): void { // NOSONAR",
        """  private startVoiceGuidanceForRecording(recording: Recording): void {
    if (!this.rastroxNavigation.supported) return;
    void (async () => {
      try {
        // A resume() call reaches startRecording() again. Reuse the existing
        // foreground navigation session so distance/progress and announced cues
        // survive a pause instead of restarting the imported route at kilometer zero.
        if (this._recording$.value !== recording || recording.paused) return;
        await this.rastroxNavigation.refreshStatus();
        if (this.rastroxNavigation.active) {
          if (this.rastroxNavigation.paused) await this.rastroxNavigation.resume();
          return;
        }
        if (recording.followingTrackUuid && recording.followingTrailOwner) {
          try {
            const followedTrack = await firstValueFrom(
              this.trackService.getFullTrackReady$(recording.followingTrackUuid, recording.followingTrailOwner)
                .pipe(filterDefined(), timeout(15000))
            );
            const segments = followedTrack.getAllPositionsSegmented().map(segment =>
              segment.map(point => ({lat: point.lat, lng: point.lng}))
            );
            if (segments.some(segment => segment.length >= 2)) {
              await this.rastroxNavigation.startRoute(recording.trail.name, segments);
              return;
            }
          } catch (error) {
            logger.info('The followed track is unavailable; using activity voice feedback.', error);
          }
        }
        await this.rastroxNavigation.startActivity(recording.trail.name);
      } catch (error) {
        logger.warn('RastroX voice guidance is unavailable; GPS recording continues.', error);
      }
    })();
  }

  private newPositionReceived(position: PointDto, recording: Recording): void { // NOSONAR""",
    )
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "    this.stopRecording(recording);\n    this.save(recording);\n    this._recording$.next(recording);",
        "    this.stopRecording(recording);\n    void this.rastroxNavigation.pause().catch(error => logger.warn('Could not pause voice guidance', error));\n    this.save(recording);\n    this._recording$.next(recording);",
    )
    # startRecording() below restarts the matching navigation session on resume.
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "    this._recording$.next(null);\n    this.stopRecording(recording);",
        "    this._recording$.next(null);\n    this.stopRecording(recording);\n    void this.rastroxNavigation.stop().catch(error => logger.warn('Could not stop voice guidance', error));",
    )

    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "      this._recording$.next(null);\n      this._db.close();",
        "      this._recording$.next(null);\n      void this.rastroxNavigation.stop().catch(error => logger.warn('Could not stop voice guidance after closing recorder DB', error));\n      this._db.close();",
    )

    # The same route preview can start guidance without creating a new recording.
    replace_once(
        "src/app/components/trail/trail.component.ts",
        "import { LiveGroupDto } from '@trailence/model/dto/live-group';",
        "import { LiveGroupDto } from '@trailence/model/dto/live-group';\nimport { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';",
    )
    replace_once(
        "src/app/components/trail/trail.component.ts",
        """      .setAction(() => this.startTrail()),
    new MenuItem().setIcon('check-list').setI18nLabel('publications.checklist')""",
        """      .setAction(() => this.startTrail()),
    new MenuItem().setIcon('location').setFixedLabel('Navegar con GPS y voz')
      .setVisible(() => !!this.trail1 && !this.trail2 && !this.recording &&
        this.tracks$.value[0]?.getAllPositionsSegmented().some(segment => segment.length >= 2) === true)
      .setAction(() => this.startRastroxNavigation()),
    new MenuItem().setIcon('check-list').setI18nLabel('publications.checklist')""",
    )
    replace_once(
        "src/app/components/trail/trail.component.ts",
        "  startTrail(): void {",
        """  async startRastroxNavigation(): Promise<void> {
    const trail = this.trail1;
    const track = this.tracks$.value[0];
    if (!trail || !track) return;
    const segments = track.getAllPositionsSegmented().map(segment =>
      segment.map(point => ({lat: point.lat, lng: point.lng}))
    );
    try {
      await this.injector.get(RastroxNavigationService).startRoute(trail.name, segments);
      this.setTab('map');
    } catch (error) {
      const toast = await this.injector.get(ToastController).create({
        message: error instanceof Error ? error.message : String(error),
        duration: 6000,
        color: 'danger',
      });
      await toast.present();
    }
  }

  startTrail(): void {""",
    )
    install_geographic_route_location()


if __name__ == "__main__":
    main()
).test(url.pathname) && !url.search && !url.hash;
    return localAsset || osmViewportTile;
  } catch {
    return false;
  }
}

const originalFetch = globalThis.fetch.bind(globalThis);
globalThis.fetch = (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
  const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (!isAllowedLocalRequest(rawUrl)) {
    return Promise.reject(new TypeError(RASTROX_LOCAL_ONLY_MESSAGE));
  }
  return originalFetch(input, init);
};

const rastroxLocalOnlyInterceptor: HttpInterceptorFn = (request, next) => {
  if (!isAllowedLocalRequest(request.url)) {
    return new Observable(subscriber => subscriber.error(new Error(RASTROX_LOCAL_ONLY_MESSAGE)));
  }
  return next(request);
};

if (globalThis.navigator.serviceWorker) {
  void globalThis.navigator.serviceWorker.getRegistrations()
    .then(registrations => Promise.all(registrations.map(registration => registration.unregister())));
}

""",
    )
    replace_once(
        "src/main.ts",
        "provideHttpClient(withXhr()),",
        "provideHttpClient(withXhr(), withInterceptors([rastroxLocalOnlyInterceptor])),",
    )
    replace_once(
        "src/main.ts",
        "enabled: environment.serviceWorker,",
        "enabled: false,",
    )

    # Native Capacitor HTTP bypasses browser interceptors, so block HTTP(S) requests before CapacitorHttp.request.
    replace_once(
        "capacitor/services/http/http-client.service.ts",
        """    return new Observable(subscriber => {
      const headers = {...request.headers};""",
        """    return new Observable(subscriber => {
      let requestUrl: URL;
      try {
        requestUrl = new URL(request.url, window.location.href);
      } catch (error) {
        subscriber.next(this.toErrorResponse(request, error));
        subscriber.complete();
        return;
      }
      if (requestUrl.protocol === 'http:' || requestUrl.protocol === 'https:') {
        subscriber.next(this.toErrorResponse(request, new Error('RastroX local-only mode blocks network requests.')));
        subscriber.complete();
        return;
      }
      const headers = {...request.headers};""",
    )

    # Add a strict Content Security Policy as a second line of defense for images, sockets, frames and styles.
    insert_before_once(
        "src/index.html",
        "  <meta charset=\"utf-8\"/>",
        "http-equiv=\"Content-Security-Policy\"",
        """  <meta http-equiv="Content-Security-Policy" content="default-src 'self' data: blob:; base-uri 'self'; connect-src 'self' https://tile.openstreetmap.org data: blob:; img-src 'self' https://tile.openstreetmap.org data: blob:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval'; worker-src 'self' blob:; media-src 'self' data: blob:; object-src 'none'; frame-src 'none'; form-action 'self'"/>
""",
    )

    # Remove the unused post-import remote source metadata and elevation lookup workflows entirely.
    replace_between_once(
        "src/app/services/functions/import.ts",
        "function importFromSources(",
        "__EOF__",
        "// Remote source metadata and server elevation enrichment are intentionally disabled in RastroX.\n",
        "Remote source metadata and server elevation enrichment are intentionally disabled",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { combineLatest, firstValueFrom, of, switchMap } from 'rxjs';",
        "import { firstValueFrom } from 'rxjs';",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { ModalController, AlertController } from '@ionic/angular';",
        "import { ModalController } from '@ionic/angular';",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { FetchSourceService } from '../fetch-source/fetch-source.service';\n",
        "",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { firstTimeout } from '@trailence/utils/rxjs/first-timeout';\n",
        "",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { Trail } from '@trailence/model/trail';\n",
        "",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { Track } from '@trailence/model/track';\n",
        "",
    )
    replace_once(
        "src/app/services/functions/import.ts",
        "import { GeoService } from '../geolocation/geo.service';\n",
        "",
    )

    # Local persistence remains enabled, but no store is ever polled or synchronized with a server.
    replace_once(
        "src/app/services/database/store/store.service.ts",
        "const AUTO_UPDATE_FROM_SERVER_EVERY = 30 * 60 * 1000;\n",
        "",
    )
    replace_once(
        "src/app/services/database/store/store.service.ts",
        """    // launch update from server every AUTO_UPDATE_FROM_SERVER_EVERY
    injector.get(NgZone).runOutsideAngular(() => {
      setInterval(() => {
        logger.info('trigger updates from server interval');
        for (const store of this._stores.value) {
          store.syncFromServer();
        }
      }, AUTO_UPDATE_FROM_SERVER_EVERY);
    });

""",
        "",
    )
    replace_once(
        "src/app/services/database/store/store.service.ts",
        """  public syncNow(): void {
    this.storeInterface.syncNowRequestedAt = Date.now();
    this.storeInterface.syncPaused = 0;
    for (const s of this._stores.value) {
      s.resetErrors();
      s.lastSync = 0;
      if (s.syncTimeout) clearTimeout(s.syncTimeout);
      s.syncTimeout = undefined;
      s.syncTimeoutDate = 0;
      s.syncFromServer();
    }
  }""",
        """  public syncNow(): void {
    logger.info('RastroX local-only mode: remote store synchronization is disabled.');
  }""",
    )
    replace_once(
        "src/app/services/database/store/store.service.ts",
        """  public triggerStoreSync(name: string): void {
    const store = this._stores.value.find(s => s.name === name);
    if (store) {
      store.lastSync = 0;
      store.syncAgain = true;
      store.fireSyncStatus();
    }
  }""",
        """  public triggerStoreSync(name: string): void {
    logger.info('RastroX local-only mode: ignored remote sync trigger', name);
  }""",
    )

    # Keep INTERNET permission for the user-confirmed, fixed-host native trip bridge.
    # Remove flavor overlays that explicitly strip the permission. Generic WebView
    # networking, HTTP clients, map downloads and background synchronization stay blocked.
    from rastrox_android_network import update_android_manifest
    for manifest_path in [
        "android/app/src/main/AndroidManifest.xml",
        "android/environments/fdroid/app/src/main/AndroidManifest.xml",
        "android/environments/playstore/app/src/main/AndroidManifest.xml",
        "android/environments/appgallery/app/src/main/AndroidManifest.xml",
    ]:
        manifest = UPSTREAM / manifest_path
        if manifest.is_file():
            changed = update_android_manifest(manifest)
            if changed:
                print(f"Permiso INTERNET acotado al puente nativo: {manifest_path}")

    # Identify visible map tile requests as RastroX, as required by the public tile provider.
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        "    super.onCreate(savedInstanceState);\n    WebView.setWebContentsDebuggingEnabled(true);",
        "    super.onCreate(savedInstanceState);\n    WebView webView = this.getBridge().getWebView();\n    String userAgent = webView.getSettings().getUserAgentString();\n    if (userAgent != null && !userAgent.contains(\"RastroX/\")) {\n      webView.getSettings().setUserAgentString(userAgent + \" RastroX/1.0 (+https://github.com/JavierGrecco/RastroX)\");\n    }\n    WebView.setWebContentsDebuggingEnabled(true);",
    )

    # Register the embedded BRouter runtime and the explicit, allowlisted trip-planning API bridge.
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        """import org.trailence.storage.LocalFilesPlugin;
""",
        """import org.trailence.storage.LocalFilesPlugin;
import org.trailence.routing.RastroxBRouterPlugin;
import org.trailence.routing.RastroxTripPlugin;
""",
    )
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        """    registerPlugin(CameraPlugin.class);
""",
        """    registerPlugin(CameraPlugin.class);
    registerPlugin(RastroxBRouterPlugin.class);
    registerPlugin(RastroxTripPlugin.class);
""",
    )

    # Import offline map packs from user-provided local ZIP files into the existing tile cache.
    insert_before_once(
        "src/app/services/map/offline-map.service.ts",
        "  public save(layer: MapLayer, crs: L.CRS, tileLayer: L.TileLayer, toDownload: Map<number, L.Point[]>): void {",
        "public async importTileBatch",
        """  public async importTileBatch(
    layerName: string,
    tiles: {z: number, x: number, y: number, blob: Blob}[],
  ): Promise<number> {
    if (tiles.length === 0) return 0;
    const table = this.tilesTables.get(layerName);
    if (!table) throw new Error('Unknown offline map layer: ' + layerName);

    const keys = tiles.map(tile => '' + tile.z + '_' + tile.y + '_' + tile.x);
    const existing = await firstValueFrom(table.metadata.getByKeys$(keys));
    const existingKeys = new Set(existing.map(metadata => metadata.key));
    const fresh = tiles.filter(tile => !existingKeys.has('' + tile.z + '_' + tile.y + '_' + tile.x));
    if (fresh.length === 0) return 0;

    const date = Date.now();
    const metadata: TileMetadata[] = fresh.map(tile => ({
      key: '' + tile.z + '_' + tile.y + '_' + tile.x,
      size: tile.blob.size,
      date,
    }));
    const blobs: BlobDto[] = fresh.map(tile => ({
      key: '' + tile.z + '_' + tile.y + '_' + tile.x,
      blob: tile.blob,
    }));
    await firstValueFrom(table.setMany$(metadata, blobs));
    return fresh.length;
  }

""",
    )

    replace_once(
        "src/app/components/map/map.component.ts",
        "import { DownloadMapTool } from './tools/download-map-tool';\n",
        "import { RastroxOfflineMapsTool } from './tools/rastrox-offline-maps-tool';\nimport { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\n",
    )
    replace_once(
        "src/app/components/map/map.component.ts",
        "new DownloadMapTool(this.downloadMapTrail).toMenuItem(() => this.getToolContext())",
        "new RastroxOfflineMapsTool().toMenuItem(() => this.getToolContext()),\n      new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext())",
    )

    # Store imported offline map tiles in the same local cache used by Leaflet.
    insert_before_once(
        "src/app/services/map/offline-map.service.ts",
        "  public save(layer: MapLayer, crs: L.CRS, tileLayer: L.TileLayer, toDownload: Map<number, L.Point[]>): void {",
        "public async importTileBatch",
        """  public async importTileBatch(
    layerName: string,
    tiles: {z: number, x: number, y: number, blob: Blob}[],
  ): Promise<number> {
    if (tiles.length === 0) return 0;
    const table = this.tilesTables.get(layerName);
    if (!table) throw new Error('Unknown offline map layer: ' + layerName);

    const keys = tiles.map(tile => '' + tile.z + '_' + tile.y + '_' + tile.x);
    const existing = await firstValueFrom(table.metadata.getByKeys$(keys));
    const existingKeys = new Set(existing.map(metadata => metadata.key));
    const fresh = tiles.filter(tile => !existingKeys.has('' + tile.z + '_' + tile.y + '_' + tile.x));
    if (fresh.length === 0) return 0;

    const date = Date.now();
    const metadata: TileMetadata[] = fresh.map(tile => ({
      key: '' + tile.z + '_' + tile.y + '_' + tile.x,
      size: tile.blob.size,
      date,
    }));
    const blobs: BlobDto[] = fresh.map(tile => ({
      key: '' + tile.z + '_' + tile.y + '_' + tile.x,
      blob: tile.blob,
    }));
    await firstValueFrom(table.setMany$(metadata, blobs));
    return fresh.length;
  }

""",
    )

    replace_once(
        "src/app/components/map/map.component.ts",
        "import { DownloadMapTool } from './tools/download-map-tool';\n",
        "import { RastroxOfflineMapsTool } from './tools/rastrox-offline-maps-tool';\nimport { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\n",
    )
    replace_once(
        "src/app/components/map/map.component.ts",
        "new DownloadMapTool(this.downloadMapTrail).toMenuItem(() => this.getToolContext())",
        "new RastroxOfflineMapsTool().toMenuItem(() => this.getToolContext()),\n      new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext())",
    )

    replace_once(
        "src/app/components/trail/trail.component.ts",
        "import { TrackOsmStatsComponent } from './osm-stats/track-osm-stats.component';",
        "import { TrackOsmStatsComponent } from './osm-stats/track-osm-stats.component';\nimport { RastroxRouteDifficultyComponent } from './rastrox-route-difficulty.component';",
    )
    replace_once(
        "src/app/components/trail/trail.component.ts",
        "        TrackOsmStatsComponent,\n",
        "        TrackOsmStatsComponent,\n        RastroxRouteDifficultyComponent,\n",
    )
    trail_page = UPSTREAM / "src" / "app" / "components" / "trail" / "trail.component.html"
    trail_page_content = trail_page.read_text(encoding="utf-8")
    if "<app-rastrox-route-difficulty " in trail_page_content:
        print("Ya personalizado: src/app/components/trail/trail.component.html")
    else:
        replace_once(
            "src/app/components/trail/trail.component.html",
            """          </div>
          @if (trail1 && !trail2) {
            <div class="trail-dates">""",
            """          </div>
          @if (trail1 && !trail2 && trail1.activity && tracks[0]) {
            <app-rastrox-route-difficulty [track]="tracks[0]" [activity]="trail1.activity"></app-rastrox-route-difficulty>
          }
          @if (trail1 && !trail2) {
            <div class="trail-dates">""",
        )

    install_translations()
    install_activity_and_difficulty_translations()
    install_destination_category_translations()
    install_import_descriptions()
    install_external_route_metadata()

    # Register the persistent native guidance service and the shared map controls.
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        "import org.trailence.routing.RastroxTripPlugin;\n",
        "import org.trailence.routing.RastroxTripPlugin;\nimport org.trailence.routing.RastroxNavigationPlugin;\n",
    )
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        "    registerPlugin(RastroxTripPlugin.class);\n",
        "    registerPlugin(RastroxTripPlugin.class);\n    registerPlugin(RastroxNavigationPlugin.class);\n",
    )
    replace_once(
        "android/app/src/main/AndroidManifest.xml",
        """      <service
        android:name="org.trailence.geolocation.BackgroundGeolocationService"
""",
        """      <service
        android:name="org.trailence.routing.RastroxNavigationService"
        android:enabled="true"
        android:exported="false"
        android:foregroundServiceType="location" />
      <service
        android:name="org.trailence.geolocation.BackgroundGeolocationService"
""",
    )

    map_component_path = UPSTREAM / "src" / "app" / "components" / "map" / "map.component.ts"
    map_component_content = map_component_path.read_text(encoding="utf-8")
    if "import { RastroxNavigationTool }" in map_component_content:
        print("Ya personalizada: herramienta de navegación global en el mapa")
    else:
        replace_once(
            "src/app/components/map/map.component.ts",
            "import { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\n",
            "import { RastroxBRouterRouteTool } from './tools/rastrox-brouter-route-tool';\nimport { RastroxNavigationTool } from './tools/rastrox-navigation-tool';\nimport { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';\n",
        )
        replace_once(
            "src/app/components/map/map.component.ts",
            "    this.mapLayersService.applyDarkMap(this.injector.get(ElementRef).nativeElement);",
            "    this.mapLayersService.applyDarkMap(this.injector.get(ElementRef).nativeElement);\n    this.whenVisible.subscribe(this.injector.get(RastroxNavigationService).status$, () => this.refreshTools(), true);",
        )
        replace_once(
            "src/app/components/map/map.component.ts",
            "new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext())",
            "new RastroxBRouterRouteTool().toMenuItem(() => this.getToolContext()),\n      new RastroxNavigationTool().toMenuItem(() => this.getToolContext())",
        )

    # Spanish UI defaults to Latin American Spanish; Android speech remains es-419.
    replace_once(
        "src/app/services/i18n/available-locales.ts",
        "displayName: 'Español',",
        "displayName: 'Español (Latinoamérica)',",
    )
    replace_once(
        "src/app/services/i18n/available-locales.ts",
        "export const DEFAULT_LOCALE_KEY: LocaleKey = 'en';",
        "export const DEFAULT_LOCALE_KEY: LocaleKey = 'es';",
    )
    replace_once(
        "src/app/services/i18n/available-locales.ts",
        """  lang = lang.toLowerCase();
  if (Object.keys(AvailableLocales).includes(lang)) return lang as LocaleKey;""",
        """  lang = lang.toLowerCase().replace('_', '-');
  if (lang === 'es-419' || lang.startsWith('es-')) return 'es';
  if (lang.startsWith('pt-')) return 'pt';
  if (Object.keys(AvailableLocales).includes(lang)) return lang as LocaleKey;""",
    )

    # Use Latin American Spanish as the default regardless of the Android/browser locale.
    # An explicit ?lang= URL parameter remains available for deliberate testing/overrides.
    replace_once(
        "src/app/services/preferences/preferences.service.ts",
        """    s = globalThis.navigator.language;
    if (s) {
      if (s.length > 2) s = s.substring(0, 2);
      s = s.toLowerCase();
      if (Object.keys(defaultPreferences).includes(s)) {
        return s as LocaleKey;
      }
    }
    for (s in globalThis.navigator.languages) {
      if (s.length > 2) s = s.substring(0, 2);
      s = s.toLowerCase();
      if (Object.keys(defaultPreferences).includes(s)) {
        return s as LocaleKey;
      }
    }
    return DEFAULT_LOCALE_KEY;""",
        "    return DEFAULT_LOCALE_KEY;",
    )

    # All GPS activity recordings start the same local voice companion. When the
    # recording follows an imported trail, the exact track is passed for turn cues.
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "import { RotateMode } from '@trailence/components/map/map-state';",
        "import { RotateMode } from '@trailence/components/map/map-state';\nimport { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';",
    )
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "    private readonly networkService: NetworkService,",
        "    private readonly networkService: NetworkService,\n    private readonly rastroxNavigation: RastroxNavigationService,",
    )
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "      this.geolocation.watchPosition(this.i18n.texts.trace_recorder.notif_message, this._geolocationListener);\n      void this.screenLockService.set(true);",
        "      this.geolocation.watchPosition(this.i18n.texts.trace_recorder.notif_message, this._geolocationListener);\n      this.startVoiceGuidanceForRecording(recording);\n      void this.screenLockService.set(true);",
    )
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "  private newPositionReceived(position: PointDto, recording: Recording): void { // NOSONAR",
        """  private startVoiceGuidanceForRecording(recording: Recording): void {
    if (!this.rastroxNavigation.supported) return;
    void (async () => {
      try {
        // A resume() call reaches startRecording() again. Reuse the existing
        // foreground navigation session so distance/progress and announced cues
        // survive a pause instead of restarting the imported route at kilometer zero.
        if (this._recording$.value !== recording || recording.paused) return;
        await this.rastroxNavigation.refreshStatus();
        if (this.rastroxNavigation.active) {
          if (this.rastroxNavigation.paused) await this.rastroxNavigation.resume();
          return;
        }
        if (recording.followingTrackUuid && recording.followingTrailOwner) {
          try {
            const followedTrack = await firstValueFrom(
              this.trackService.getFullTrackReady$(recording.followingTrackUuid, recording.followingTrailOwner)
                .pipe(filterDefined(), timeout(15000))
            );
            const segments = followedTrack.getAllPositionsSegmented().map(segment =>
              segment.map(point => ({lat: point.lat, lng: point.lng}))
            );
            if (segments.some(segment => segment.length >= 2)) {
              await this.rastroxNavigation.startRoute(recording.trail.name, segments);
              return;
            }
          } catch (error) {
            logger.info('The followed track is unavailable; using activity voice feedback.', error);
          }
        }
        await this.rastroxNavigation.startActivity(recording.trail.name);
      } catch (error) {
        logger.warn('RastroX voice guidance is unavailable; GPS recording continues.', error);
      }
    })();
  }

  private newPositionReceived(position: PointDto, recording: Recording): void { // NOSONAR""",
    )
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "    this.stopRecording(recording);\n    this.save(recording);\n    this._recording$.next(recording);",
        "    this.stopRecording(recording);\n    void this.rastroxNavigation.pause().catch(error => logger.warn('Could not pause voice guidance', error));\n    this.save(recording);\n    this._recording$.next(recording);",
    )
    # startRecording() below restarts the matching navigation session on resume.
    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "    this._recording$.next(null);\n    this.stopRecording(recording);",
        "    this._recording$.next(null);\n    this.stopRecording(recording);\n    void this.rastroxNavigation.stop().catch(error => logger.warn('Could not stop voice guidance', error));",
    )

    replace_once(
        "src/app/services/trace-recorder/trace-recorder.service.ts",
        "      this._recording$.next(null);\n      this._db.close();",
        "      this._recording$.next(null);\n      void this.rastroxNavigation.stop().catch(error => logger.warn('Could not stop voice guidance after closing recorder DB', error));\n      this._db.close();",
    )

    # The same route preview can start guidance without creating a new recording.
    replace_once(
        "src/app/components/trail/trail.component.ts",
        "import { LiveGroupDto } from '@trailence/model/dto/live-group';",
        "import { LiveGroupDto } from '@trailence/model/dto/live-group';\nimport { RastroxNavigationService } from '@trailence/services/rastrox/rastrox-navigation.service';",
    )
    replace_once(
        "src/app/components/trail/trail.component.ts",
        """      .setAction(() => this.startTrail()),
    new MenuItem().setIcon('check-list').setI18nLabel('publications.checklist')""",
        """      .setAction(() => this.startTrail()),
    new MenuItem().setIcon('location').setFixedLabel('Navegar con GPS y voz')
      .setVisible(() => !!this.trail1 && !this.trail2 && !this.recording &&
        this.tracks$.value[0]?.getAllPositionsSegmented().some(segment => segment.length >= 2) === true)
      .setAction(() => this.startRastroxNavigation()),
    new MenuItem().setIcon('check-list').setI18nLabel('publications.checklist')""",
    )
    replace_once(
        "src/app/components/trail/trail.component.ts",
        "  startTrail(): void {",
        """  async startRastroxNavigation(): Promise<void> {
    const trail = this.trail1;
    const track = this.tracks$.value[0];
    if (!trail || !track) return;
    const segments = track.getAllPositionsSegmented().map(segment =>
      segment.map(point => ({lat: point.lat, lng: point.lng}))
    );
    try {
      await this.injector.get(RastroxNavigationService).startRoute(trail.name, segments);
      this.setTab('map');
    } catch (error) {
      const toast = await this.injector.get(ToastController).create({
        message: error instanceof Error ? error.message : String(error),
        duration: 6000,
        color: 'danger',
      });
      await toast.present();
    }
  }

  startTrail(): void {""",
    )
    install_geographic_route_location()


if __name__ == "__main__":
    main()
