#!/usr/bin/env python3
"""Apply deterministic RastroX adaptations to the pinned Trailence source."""

from pathlib import Path
import json
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = ROOT / "upstream" / "trailence-front"
FIT_PARSER_VERSION = "6.2.10"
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


TTS_TRANSLATIONS = {
    "en": {
        "rastrox_tts_section_title": "Navigation voice",
        "rastrox_tts_explanation": "Download a voice once to use it offline. Select one and try the sample before using it for guidance.",
        "rastrox_tts_download": "Download",
        "rastrox_tts_test": "Try voice",
        "rastrox_tts_stop": "Stop",
        "rastrox_tts_delete": "Remove",
        "rastrox_tts_speed": "Speaking speed",
        "rastrox_tts_female": "Female",
        "rastrox_tts_male": "Male",
        "rastrox_tts_gender_unverified": "Voice profile not yet verified",
        "rastrox_tts_source": "Voice source",
        "rastrox_tts_noncommercial_accept": "I accept Laura's CC BY-NC 4.0 license: non-commercial use only.",
        "rastrox_tts_dictionary_note": "Download Daniela or Ald first to install the shared pronunciation dictionary required by Laura and Alejo.",
        "rastrox_tts_license_note": "Laura is offered only for non-commercial use. The other listed models use MIT."
    },
    "es": {
        "rastrox_tts_section_title": "Voz de navegación",
        "rastrox_tts_explanation": "Descargá una voz una sola vez para usarla sin conexión. Elegí una y probá la muestra antes de usarla para indicaciones.",
        "rastrox_tts_download": "Descargar",
        "rastrox_tts_test": "Probar voz",
        "rastrox_tts_stop": "Detener",
        "rastrox_tts_delete": "Eliminar",
        "rastrox_tts_speed": "Velocidad de habla",
        "rastrox_tts_female": "Femenina",
        "rastrox_tts_male": "Masculina",
        "rastrox_tts_gender_unverified": "Perfil de voz pendiente de validar",
        "rastrox_tts_source": "Fuente de la voz",
        "rastrox_tts_noncommercial_accept": "Acepto la licencia CC BY-NC 4.0 de Laura: solo uso no comercial.",
        "rastrox_tts_dictionary_note": "Descargá primero Daniela o Ald para instalar el diccionario de pronunciación compartido por Laura y Alejo.",
        "rastrox_tts_license_note": "Laura se ofrece únicamente para uso no comercial. Los otros modelos listados usan MIT."
    },
    "de": {
        "rastrox_tts_section_title": "Navigationsstimme",
        "rastrox_tts_explanation": "Lade eine Stimme einmal herunter, um sie offline zu verwenden. Wähle eine Stimme und teste sie vor der Navigation.",
        "rastrox_tts_download": "Herunterladen",
        "rastrox_tts_test": "Stimme testen",
        "rastrox_tts_stop": "Stopp",
        "rastrox_tts_delete": "Entfernen",
        "rastrox_tts_speed": "Sprechgeschwindigkeit",
        "rastrox_tts_female": "Weiblich",
        "rastrox_tts_male": "Männlich",
        "rastrox_tts_gender_unverified": "Stimmenprofil noch nicht bestätigt",
        "rastrox_tts_source": "Stimmenquelle",
        "rastrox_tts_noncommercial_accept": "Ich akzeptiere Lauras CC BY-NC 4.0-Lizenz: nur nichtkommerzielle Nutzung.",
        "rastrox_tts_dictionary_note": "Lade zuerst Daniela oder Ald herunter, um das von Laura und Alejo benötigte Aussprachedictionary zu installieren.",
        "rastrox_tts_license_note": "Laura ist nur für nichtkommerzielle Nutzung verfügbar. Die anderen Modelle verwenden MIT."
    },
    "fr": {
        "rastrox_tts_section_title": "Voix de navigation",
        "rastrox_tts_explanation": "Téléchargez une voix une fois pour l'utiliser hors ligne. Sélectionnez-la et écoutez l'exemple avant la navigation.",
        "rastrox_tts_download": "Télécharger",
        "rastrox_tts_test": "Tester la voix",
        "rastrox_tts_stop": "Arrêter",
        "rastrox_tts_delete": "Supprimer",
        "rastrox_tts_speed": "Vitesse de parole",
        "rastrox_tts_female": "Féminine",
        "rastrox_tts_male": "Masculine",
        "rastrox_tts_gender_unverified": "Profil vocal non encore vérifié",
        "rastrox_tts_source": "Source de la voix",
        "rastrox_tts_noncommercial_accept": "J'accepte la licence CC BY-NC 4.0 de Laura : usage non commercial uniquement.",
        "rastrox_tts_dictionary_note": "Téléchargez d'abord Daniela ou Ald pour installer le dictionnaire de prononciation partagé par Laura et Alejo.",
        "rastrox_tts_license_note": "Laura est proposée uniquement pour un usage non commercial. Les autres modèles utilisent MIT."
    },
    "it": {
        "rastrox_tts_section_title": "Voce di navigazione",
        "rastrox_tts_explanation": "Scarica una voce una sola volta per usarla offline. Selezionala e prova l'esempio prima della navigazione.",
        "rastrox_tts_download": "Scarica",
        "rastrox_tts_test": "Prova voce",
        "rastrox_tts_stop": "Interrompi",
        "rastrox_tts_delete": "Rimuovi",
        "rastrox_tts_speed": "Velocità del parlato",
        "rastrox_tts_female": "Femminile",
        "rastrox_tts_male": "Maschile",
        "rastrox_tts_gender_unverified": "Profilo vocale non ancora verificato",
        "rastrox_tts_source": "Fonte della voce",
        "rastrox_tts_noncommercial_accept": "Accetto la licenza CC BY-NC 4.0 di Laura: solo uso non commerciale.",
        "rastrox_tts_dictionary_note": "Scarica prima Daniela o Ald per installare il dizionario di pronuncia condiviso da Laura e Alejo.",
        "rastrox_tts_license_note": "Laura è disponibile solo per uso non commerciale. Gli altri modelli usano MIT."
    },
    "pt": {
        "rastrox_tts_section_title": "Voz de navegação",
        "rastrox_tts_explanation": "Baixe uma voz uma vez para usá-la offline. Selecione e teste a amostra antes de usar na navegação.",
        "rastrox_tts_download": "Baixar",
        "rastrox_tts_test": "Testar voz",
        "rastrox_tts_stop": "Parar",
        "rastrox_tts_delete": "Remover",
        "rastrox_tts_speed": "Velocidade da fala",
        "rastrox_tts_female": "Feminina",
        "rastrox_tts_male": "Masculina",
        "rastrox_tts_gender_unverified": "Perfil de voz ainda não verificado",
        "rastrox_tts_source": "Origem da voz",
        "rastrox_tts_noncommercial_accept": "Aceito a licença CC BY-NC 4.0 de Laura: somente uso não comercial.",
        "rastrox_tts_dictionary_note": "Baixe Daniela ou Ald primeiro para instalar o dicionário de pronúncia compartilhado por Laura e Alejo.",
        "rastrox_tts_license_note": "Laura é oferecida apenas para uso não comercial. Os outros modelos usam MIT."
    }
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


def install_fit_parser_dependency() -> None:
    package_path = UPSTREAM / "package.json"
    lock_path = UPSTREAM / "package-lock.json"
    package = json.loads(package_path.read_text(encoding="utf-8"))
    dependencies = package.setdefault("dependencies", {})
    changed = dependencies.get("fit-file-parser") != FIT_PARSER_VERSION
    if changed:
        dependencies["fit-file-parser"] = FIT_PARSER_VERSION
        package_path.write_text(json.dumps(package, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Dependencia FIT fijada: fit-file-parser@{FIT_PARSER_VERSION}")

    lock = json.loads(lock_path.read_text(encoding="utf-8")) if lock_path.is_file() else {}
    root_dependencies = lock.get("packages", {}).get("", {}).get("dependencies", {})
    package_entry = lock.get("packages", {}).get("node_modules/fit-file-parser", {})
    lock_ready = (root_dependencies.get("fit-file-parser") == FIT_PARSER_VERSION and package_entry.get("version") == FIT_PARSER_VERSION)
    if changed or not lock_ready:
        subprocess.run(["npm", "install", "--package-lock-only", "--ignore-scripts", "--no-audit", "--no-fund"], cwd=UPSTREAM, check=True)
        lock = json.loads(lock_path.read_text(encoding="utf-8"))
        resolved = lock.get("packages", {}).get("node_modules/fit-file-parser", {}).get("version")
        if resolved != FIT_PARSER_VERSION:
            raise SystemExit(f"No se pudo fijar fit-file-parser@{FIT_PARSER_VERSION} en package-lock.json")
        print(f"package-lock.json actualizado con fit-file-parser@{FIT_PARSER_VERSION}")

def replace_once(relative_path: str, before: str, after: str) -> None:
    path = UPSTREAM / relative_path
    if not path.is_file():
        raise SystemExit(f"Falta el archivo upstream esperado: {path}")

    content = path.read_text(encoding="utf-8")
    # Some insertions deliberately retain the original anchor as part of
    # the replacement. Check the complete replacement first to stay idempotent.
    if after in content:
        print(f"Ya personalizado: {relative_path}")
        return

    before_count = content.count(before)
    if before_count == 1:
        path.write_text(content.replace(before, after, 1), encoding="utf-8")
        print(f"Personalizado: {relative_path}")
        return

    raise SystemExit(
        f"Conflicto de personalización en {relative_path}: "
        f"texto original={before_count}, texto RastroX=0. "
        "No se modificó el archivo."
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



def install_tts_customizations() -> None:
    ts = "src/app/pages/preferences/preferences.page.ts"
    html = "src/app/pages/preferences/preferences.page.html"

    replace_once(
        ts,
        "import { DropFileTarget } from '@trailence/utils/drop-file-target.directive';",
        "import { RastroXTtsService, RastroXTtsVoice } from '@trailence/services/rastrox/rastrox-tts.service';\nimport { DropFileTarget } from '@trailence/utils/drop-file-target.directive';",
    )
    replace_once(
        ts,
        "    private readonly avatarService: AvatarService,\n    private readonly injector: Injector,",
        "    private readonly avatarService: AvatarService,\n    private readonly ttsService: RastroXTtsService,\n    private readonly injector: Injector,",
    )
    replace_once(
        ts,
        "  avatarDto?: AvatarDto;",
        """  avatarDto?: AvatarDto;
  ttsVoices: RastroXTtsVoice[] = [];
  ttsSelectedVoice = 'daniela-ar';
  ttsSpeed = 1;
  ttsBusy = false;
  ttsPlayingVoice = '';
  ttsError = '';
  ttsMessage = '';
  ttsAcceptLaura = false;""",
    )
    replace_once(
        ts,
        "    avatarService.refreshMyAvatarDto();",
        "    avatarService.refreshMyAvatarDto();\n    void this.refreshTtsVoices();",
    )
    insert_before_once(
        ts,
        "  ngOnDestroy(): void {",
        "  async stopTtsVoice(): Promise<void>",
        """  async stopTtsVoice(): Promise<void> {
    try {
      await this.ttsService.stop();
    } catch (error) {
      this.ttsError = error instanceof Error ? error.message : String(error);
    } finally {
      this.ttsPlayingVoice = '';
      this.ttsBusy = false;
    }
  }

""",
    )
    insert_before_once(
        ts,
        "  ngOnDestroy(): void {",
        "  async refreshTtsVoices(): Promise<void>",
        """  async refreshTtsVoices(): Promise<void> {
    this.ttsBusy = true;
    this.ttsError = '';
    try {
      const result = await this.ttsService.getVoices();
      this.ttsVoices = result.voices ?? [];
      this.ttsSelectedVoice = result.selectedVoice ?? 'daniela-ar';
      const savedSpeed = Number(localStorage.getItem('rastrox.tts.speed') ?? '1');
      this.ttsSpeed = Number.isFinite(savedSpeed) ? Math.max(0.75, Math.min(1.35, savedSpeed)) : 1;
    } catch (error) {
      this.ttsError = error instanceof Error ? error.message : String(error);
    } finally {
      this.ttsBusy = false;
    }
  }

  async downloadTtsVoice(voice: RastroXTtsVoice): Promise<void> {
    this.ttsBusy = true;
    this.ttsError = '';
    this.ttsMessage = '';
    try {
      await this.ttsService.downloadVoice(voice.id, this.ttsAcceptLaura && voice.nonCommercialOnly);
      await this.refreshTtsVoices();
      this.ttsMessage = voice.name + ' instalada. Ya funciona sin conexión.';
    } catch (error) {
      this.ttsError = error instanceof Error ? error.message : String(error);
    } finally {
      this.ttsBusy = false;
    }
  }

  async selectTtsVoice(voiceId: string | undefined): Promise<void> {
    if (!voiceId || !this.ttsVoices.some(voice => voice.id === voiceId && voice.installed)) return;
    try {
      await this.ttsService.selectVoice(voiceId);
      this.ttsSelectedVoice = voiceId;
      this.ttsMessage = 'Voz de navegación actualizada.';
      this.ttsError = '';
    } catch (error) {
      this.ttsError = error instanceof Error ? error.message : String(error);
    }
  }

  async testTtsVoice(voice: RastroXTtsVoice): Promise<void> {
    if (!voice.installed) return;
    this.ttsBusy = true;
    this.ttsPlayingVoice = voice.id;
    this.ttsError = '';
    try {
      await this.ttsService.speak('RastroX. La próxima indicación está a trescientos metros. La ruta continúa por la avenida principal.', this.ttsSpeed, voice.id);
    } catch (error) {
      this.ttsError = error instanceof Error ? error.message : String(error);
    } finally {
      this.ttsPlayingVoice = '';
      this.ttsBusy = false;
    }
  }

  async removeTtsVoice(voice: RastroXTtsVoice): Promise<void> {
    try {
      await this.ttsService.deleteVoice(voice.id);
      await this.refreshTtsVoices();
      this.ttsMessage = voice.name + ' eliminada del dispositivo.';
    } catch (error) {
      this.ttsError = error instanceof Error ? error.message : String(error);
    }
  }

  setTtsSpeed(value: number | { lower: number; upper: number } | null | undefined): void {
    const raw = typeof value === 'number' ? value : (value && typeof value === 'object' ? value.lower : 1);
    const speed = Math.max(0.75, Math.min(1.35, Number(raw) || 1));
    this.ttsSpeed = speed;
    localStorage.setItem('rastrox.tts.speed', String(speed));
  }

""",
    )
    insert_before_once(
        html,
        '  <div class="page-section-title">{{i18n.texts.pages.preferences.display_section_title}}</div>',
        "rastrox_tts_section_title",
        """  <div class="page-section-title">{{i18n.texts.pages.preferences.rastrox_tts_section_title}}</div>
  <div class="preference">
    <div class="icon"><ion-icon name="volume-high"></ion-icon></div>
    <div class="preference-content">
      <div class="title">{{i18n.texts.pages.preferences.rastrox_tts_section_title}}</div>
      <div class="explaination">{{i18n.texts.pages.preferences.rastrox_tts_explanation}}</div>
      <div class="value">
        <ion-radio-group [value]="ttsSelectedVoice" (ionChange)="selectTtsVoice($event.detail.value)">
          @for (voice of ttsVoices; track voice.id) {
            <div class="tts-voice-option">
              <ion-radio [value]="voice.id" [disabled]="!voice.installed" labelPlacement="end">
                <div>
                  <strong>{{voice.name}}</strong> · {{voice.region}}
                  <div class="explaination">
                    {{voice.gender === 'female' ? i18n.texts.pages.preferences.rastrox_tts_female : (voice.gender === 'male' ? i18n.texts.pages.preferences.rastrox_tts_male : i18n.texts.pages.preferences.rastrox_tts_gender_unverified)}}
                    @if (!voice.genderVerified && voice.gender !== 'unknown') { · {{i18n.texts.pages.preferences.rastrox_tts_gender_unverified}} }
                    · {{voice.quality}} · {{voice.license}}
                  </div>
                  <div class="explaination">{{i18n.texts.pages.preferences.rastrox_tts_source}}: {{voice.attribution}}</div>
                </div>
              </ion-radio>
              <div class="tts-voice-buttons">
                @if (!voice.installed) {
                  <ion-button size="small" fill="outline" [disabled]="ttsBusy || !voice.canInstall || (voice.nonCommercialOnly && !ttsAcceptLaura)" (click)="downloadTtsVoice(voice)">
                    {{i18n.texts.pages.preferences.rastrox_tts_download}}
                  </ion-button>
                } @else {
                  <ion-button size="small" fill="outline" [disabled]="ttsBusy" (click)="testTtsVoice(voice)">
                    {{ttsPlayingVoice === voice.id ? '...' : i18n.texts.pages.preferences.rastrox_tts_test}}
                  </ion-button>
                  @if (ttsPlayingVoice === voice.id) {
                    <ion-button size="small" color="danger" fill="clear" (click)="stopTtsVoice()">
                      {{i18n.texts.pages.preferences.rastrox_tts_stop}}
                    </ion-button>
                  }
                  @if (voice.id !== ttsSelectedVoice) {
                    <ion-button size="small" fill="clear" color="medium" [disabled]="ttsBusy" (click)="removeTtsVoice(voice)">
                      {{i18n.texts.pages.preferences.rastrox_tts_delete}}
                    </ion-button>
                  }
                }
              </div>
              @if (voice.nonCommercialOnly) {
                <div class="explaination">{{i18n.texts.pages.preferences.rastrox_tts_license_note}}</div>
              }
              @if (!voice.canInstall && !voice.installed) {
                <div class="explaination">{{i18n.texts.pages.preferences.rastrox_tts_dictionary_note}}</div>
              }
            </div>
          }
        </ion-radio-group>
        <div style="margin-top: 10px;">
          <ion-toggle [checked]="ttsAcceptLaura" (ionChange)="ttsAcceptLaura = $event.detail.checked">
            {{i18n.texts.pages.preferences.rastrox_tts_noncommercial_accept}}
          </ion-toggle>
        </div>
        @if (ttsBusy) {
          <div style="display: flex; align-items: center; gap: 8px; margin-top: 8px;">
            <ion-spinner name="crescent"></ion-spinner>
          </div>
        }
        <div style="margin-top: 12px;">
          <div class="sub-title">{{i18n.texts.pages.preferences.rastrox_tts_speed}} · {{ttsSpeed.toFixed(2)}}×</div>
          <ion-range min="0.75" max="1.35" step="0.05" [value]="ttsSpeed" (ionChange)="setTtsSpeed($event.detail.value)"></ion-range>
        </div>
        @if (ttsError) { <div class="explaination" style="color: var(--ion-color-danger);">{{ttsError}}</div> }
        @if (ttsMessage) { <div class="explaination">{{ttsMessage}}</div> }
      </div>
    </div>
  </div>

""",
    )
    for lang, values in TTS_TRANSLATIONS.items():
        path = UPSTREAM / "src" / "assets" / "i18n" / f"{lang}.68.json"
        if not path.is_file():
            raise SystemExit(f"No se encontró el archivo de idioma para TTS: {path}")
        data = json.loads(path.read_text(encoding="utf-8"))
        page = data.setdefault("pages", {}).setdefault("preferences", {})
        for key, value in values.items():
            if key in page and page[key] != value:
                raise SystemExit(f"Conflicto de traducción TTS en {lang}: {key}")
        merged = {**page, **values}
        if merged != page:
            data["pages"]["preferences"] = merged
            path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
            print(f"Traducciones TTS instaladas: {lang}")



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

    install_custom_files()
    install_tts_customizations()
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        "    registerPlugin(CameraPlugin.class);",
        "    registerPlugin(CameraPlugin.class);\n    registerPlugin(RastroXTtsPlugin.class);",
    )
    replace_once(
        "android/app/build.gradle",
        "    implementation project(':capacitor-android')",
        "    implementation project(':capacitor-android')\n    implementation \"org.apache.commons:commons-compress:1.28.0\"\n    implementation \"commons-io:commons-io:2.20.0\"\n    implementation \"commons-codec:commons-codec:1.19.0\"",
    )
    install_fit_parser_dependency()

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
