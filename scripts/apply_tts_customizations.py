#!/usr/bin/env python3
"""Install the integrated RastroX TTS preferences and BRouter hint adapter."""

from pathlib import Path
import json
import shutil
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = ROOT / "upstream" / "trailence-front"

TTS_TRANSLATIONS = {
    "en": {
        "rastrox_theme_intermediate": "Soft",
        "rastrox_tts_section_title": "Navigation voice",
        "rastrox_tts_explanation": "Choose any voice installed in Android or download a RastroX offline voice. Android voices marked as online may need a connection.",
        "rastrox_tts_download": "Download",
        "rastrox_tts_test": "Try voice",
        "rastrox_tts_stop": "Stop",
        "rastrox_tts_delete": "Remove",
        "rastrox_tts_speed": "Speaking speed",
        "rastrox_tts_female": "Female",
        "rastrox_tts_male": "Male",
        "rastrox_tts_gender_unverified": "Voice profile not verified",
        "rastrox_tts_source": "Source",
        "rastrox_tts_noncommercial_accept": "I accept Laura's CC BY-NC 4.0 license: non-commercial use only.",
        "rastrox_tts_dictionary_note": "Download Daniela or Ald first to install the shared pronunciation dictionary required by Laura and Alejo.",
        "rastrox_tts_license_note": "Laura is available for non-commercial use only.",
        "rastrox_tts_android_online": "Android · requires network",
        "rastrox_tts_android_offline": "Android · available offline",
        "rastrox_tts_local": "RastroX · offline after download"
    },
    "es": {
        "rastrox_theme_intermediate": "Intermedio",
        "rastrox_tts_section_title": "Voz de navegación",
        "rastrox_tts_explanation": "Elegí cualquier voz instalada en Android o descargá una voz offline de RastroX. Las voces Android marcadas como online pueden necesitar conexión.",
        "rastrox_tts_download": "Descargar",
        "rastrox_tts_test": "Probar voz",
        "rastrox_tts_stop": "Detener",
        "rastrox_tts_delete": "Eliminar",
        "rastrox_tts_speed": "Velocidad de habla",
        "rastrox_tts_female": "Femenina",
        "rastrox_tts_male": "Masculina",
        "rastrox_tts_gender_unverified": "Perfil de voz sin verificar",
        "rastrox_tts_source": "Origen",
        "rastrox_tts_noncommercial_accept": "Acepto la licencia CC BY-NC 4.0 de Laura: solo uso no comercial.",
        "rastrox_tts_dictionary_note": "Descargá primero Daniela o Ald para instalar el diccionario de pronunciación compartido por Laura y Alejo.",
        "rastrox_tts_license_note": "Laura está disponible únicamente para uso no comercial.",
        "rastrox_tts_android_online": "Android · requiere conexión",
        "rastrox_tts_android_offline": "Android · disponible sin conexión",
        "rastrox_tts_local": "RastroX · offline después de descargar"
    },
    "de": {
        "rastrox_theme_intermediate": "Gedämpft",
        "rastrox_tts_section_title": "Navigationsstimme",
        "rastrox_tts_explanation": "Wähle eine in Android installierte Stimme oder lade eine Offline-Stimme von RastroX herunter. Als online markierte Android-Stimmen benötigen möglicherweise eine Verbindung.",
        "rastrox_tts_download": "Herunterladen",
        "rastrox_tts_test": "Stimme testen",
        "rastrox_tts_stop": "Stopp",
        "rastrox_tts_delete": "Entfernen",
        "rastrox_tts_speed": "Sprechgeschwindigkeit",
        "rastrox_tts_female": "Weiblich",
        "rastrox_tts_male": "Männlich",
        "rastrox_tts_gender_unverified": "Stimmenprofil nicht verifiziert",
        "rastrox_tts_source": "Quelle",
        "rastrox_tts_noncommercial_accept": "Ich akzeptiere Lauras CC BY-NC 4.0-Lizenz: nur nichtkommerzielle Nutzung.",
        "rastrox_tts_dictionary_note": "Lade zuerst Daniela oder Ald herunter, um das gemeinsame Aussprachedictionary zu installieren.",
        "rastrox_tts_license_note": "Laura ist nur für nichtkommerzielle Nutzung verfügbar.",
        "rastrox_tts_android_online": "Android · Internet erforderlich",
        "rastrox_tts_android_offline": "Android · offline verfügbar",
        "rastrox_tts_local": "RastroX · nach Download offline"
    },
    "fr": {
        "rastrox_theme_intermediate": "Intermédiaire",
        "rastrox_tts_section_title": "Voix de navigation",
        "rastrox_tts_explanation": "Choisissez une voix installée dans Android ou téléchargez une voix hors ligne RastroX. Les voix Android marquées en ligne peuvent nécessiter une connexion.",
        "rastrox_tts_download": "Télécharger",
        "rastrox_tts_test": "Tester la voix",
        "rastrox_tts_stop": "Arrêter",
        "rastrox_tts_delete": "Supprimer",
        "rastrox_tts_speed": "Vitesse de parole",
        "rastrox_tts_female": "Féminine",
        "rastrox_tts_male": "Masculine",
        "rastrox_tts_gender_unverified": "Profil vocal non vérifié",
        "rastrox_tts_source": "Source",
        "rastrox_tts_noncommercial_accept": "J'accepte la licence CC BY-NC 4.0 de Laura : usage non commercial uniquement.",
        "rastrox_tts_dictionary_note": "Téléchargez d'abord Daniela ou Ald pour installer le dictionnaire de prononciation partagé.",
        "rastrox_tts_license_note": "Laura est disponible uniquement pour un usage non commercial.",
        "rastrox_tts_android_online": "Android · connexion requise",
        "rastrox_tts_android_offline": "Android · disponible hors ligne",
        "rastrox_tts_local": "RastroX · hors ligne après téléchargement"
    },
    "it": {
        "rastrox_theme_intermediate": "Intermedio",
        "rastrox_tts_section_title": "Voce di navigazione",
        "rastrox_tts_explanation": "Scegli una voce installata in Android oppure scarica una voce offline RastroX. Le voci Android online possono richiedere una connessione.",
        "rastrox_tts_download": "Scarica",
        "rastrox_tts_test": "Prova voce",
        "rastrox_tts_stop": "Ferma",
        "rastrox_tts_delete": "Rimuovi",
        "rastrox_tts_speed": "Velocità di lettura",
        "rastrox_tts_female": "Femminile",
        "rastrox_tts_male": "Maschile",
        "rastrox_tts_gender_unverified": "Profilo vocale non verificato",
        "rastrox_tts_source": "Fonte",
        "rastrox_tts_noncommercial_accept": "Accetto la licenza CC BY-NC 4.0 di Laura: solo uso non commerciale.",
        "rastrox_tts_dictionary_note": "Scarica prima Daniela o Ald per installare il dizionario di pronuncia condiviso.",
        "rastrox_tts_license_note": "Laura è disponibile solo per uso non commerciale.",
        "rastrox_tts_android_online": "Android · richiede rete",
        "rastrox_tts_android_offline": "Android · disponibile offline",
        "rastrox_tts_local": "RastroX · offline dopo il download"
    },
    "pt": {
        "rastrox_theme_intermediate": "Intermediário",
        "rastrox_tts_section_title": "Voz de navegação",
        "rastrox_tts_explanation": "Escolha qualquer voz instalada no Android ou baixe uma voz offline do RastroX. Vozes Android marcadas como online podem precisar de conexão.",
        "rastrox_tts_download": "Baixar",
        "rastrox_tts_test": "Testar voz",
        "rastrox_tts_stop": "Parar",
        "rastrox_tts_delete": "Remover",
        "rastrox_tts_speed": "Velocidade da fala",
        "rastrox_tts_female": "Feminina",
        "rastrox_tts_male": "Masculina",
        "rastrox_tts_gender_unverified": "Perfil de voz não verificado",
        "rastrox_tts_source": "Origem",
        "rastrox_tts_noncommercial_accept": "Aceito a licença CC BY-NC 4.0 de Laura: somente uso não comercial.",
        "rastrox_tts_dictionary_note": "Baixe Daniela ou Ald primeiro para instalar o dicionário de pronúncia compartilhado.",
        "rastrox_tts_license_note": "Laura está disponível apenas para uso não comercial.",
        "rastrox_tts_android_online": "Android · requer conexão",
        "rastrox_tts_android_offline": "Android · disponível offline",
        "rastrox_tts_local": "RastroX · offline após o download"
    }
}

RastroX_NAV_MENU_TRANSLATIONS = {
    "en": {
        "start_trace": "Start activity",
        "current_trace": "Activity in progress",
        "rastrox_section_title": "RastroX",
        "rastrox_places": "My places",
        "rastrox_trips": "Trips",
        "rastrox_collections": "My collections",
        "rastrox_settings": "RastroX settings",
    },
    "es": {
        "start_trace": "Iniciar actividad",
        "current_trace": "Actividad en curso",
        "rastrox_section_title": "RastroX",
        "rastrox_places": "Mis lugares",
        "rastrox_trips": "Viajes",
        "rastrox_collections": "Mis colecciones",
        "rastrox_settings": "Ajustes RastroX",
    },
    "de": {
        "start_trace": "Aktivität starten",
        "current_trace": "Aktivität läuft",
        "rastrox_section_title": "RastroX",
        "rastrox_places": "Meine Orte",
        "rastrox_trips": "Reisen",
        "rastrox_collections": "Meine Sammlungen",
        "rastrox_settings": "RastroX-Einstellungen",
    },
    "fr": {
        "start_trace": "Démarrer une activité",
        "current_trace": "Activité en cours",
        "rastrox_section_title": "RastroX",
        "rastrox_places": "Mes lieux",
        "rastrox_trips": "Voyages",
        "rastrox_collections": "Mes collections",
        "rastrox_settings": "Paramètres RastroX",
    },
    "it": {
        "start_trace": "Avvia attività",
        "current_trace": "Attività in corso",
        "rastrox_section_title": "RastroX",
        "rastrox_places": "I miei luoghi",
        "rastrox_trips": "Viaggi",
        "rastrox_collections": "Le mie raccolte",
        "rastrox_settings": "Impostazioni RastroX",
    },
    "pt": {
        "start_trace": "Iniciar atividade",
        "current_trace": "Atividade em andamento",
        "rastrox_section_title": "RastroX",
        "rastrox_places": "Meus lugares",
        "rastrox_trips": "Viagens",
        "rastrox_collections": "Minhas coleções",
        "rastrox_settings": "Configurações RastroX",
    },
}



def replace_once(relative_path: str, before: str, after: str) -> None:
    path = UPSTREAM / relative_path
    if not path.is_file():
        raise SystemExit(f"Falta el archivo upstream esperado: {path}")
    current = path.read_text(encoding="utf-8")

    positions: list[int] = []
    cursor = 0
    while True:
        index = current.find(before, cursor)
        if index < 0:
            break
        positions.append(index)
        cursor = index + 1

    if after == "":
        if not positions:
            return
        if len(positions) != 1:
            raise SystemExit(
                f"Conflicto de personalización en {relative_path}: "
                f"texto original={len(positions)}, esperado=1."
            )
        index = positions[0]
        updated = current[:index] + current[index + len(before):]
    else:
        after_positions: list[int] = []
        cursor = 0
        while True:
            index = current.find(after, cursor)
            if index < 0:
                break
            after_positions.append(index)
            cursor = index + 1

        # A replacement may itself contain the original anchor (e.g. an
        # import line or CSS indentation). Such nested occurrences are already
        # applied; only replace an original occurrence outside a full target.
        active_positions = [
            index for index in positions
            if not any(
                target <= index and index + len(before) <= target + len(after)
                for target in after_positions
            )
        ]
        if not active_positions:
            if after_positions:
                return
            raise SystemExit(
                f"Conflicto de personalización en {relative_path}: "
                "no se encontró el texto original ni el reemplazo esperado."
            )
        if len(active_positions) != 1:
            raise SystemExit(
                f"Conflicto de personalización en {relative_path}: "
                f"texto original independiente={len(active_positions)}, esperado=1."
            )
        index = active_positions[0]
        updated = current[:index] + after + current[index + len(before):]

    path.write_text(updated, encoding="utf-8")
    print(f"Personalizado: {relative_path}")


def insert_before_once(relative_path: str, anchor: str, marker: str, insertion: str) -> None:
    path = UPSTREAM / relative_path
    if not path.is_file():
        raise SystemExit(f"Falta el archivo upstream esperado: {path}")
    current = path.read_text(encoding="utf-8")
    if marker in current:
        return
    count = current.count(anchor)
    if count != 1:
        raise SystemExit(f"Ancla TTS encontrada {count} veces en {relative_path}")
    path.write_text(current.replace(anchor, insertion + anchor, 1), encoding="utf-8")
    print(f"Acceso TTS agregado: {relative_path}")


def install_tts_preferences() -> None:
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
    if (voice.source === 'android') return;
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
      await this.ttsService.speak('RastroX. La próxima indicación está a trescientos metros. En la rotonda, tomá la segunda salida.', this.ttsSpeed, voice.id);
    } catch (error) {
      this.ttsError = error instanceof Error ? error.message : String(error);
    } finally {
      this.ttsPlayingVoice = '';
      this.ttsBusy = false;
    }
  }

  async removeTtsVoice(voice: RastroXTtsVoice): Promise<void> {
    if (voice.source === 'android') return;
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
    void this.ttsService.setSpeed(speed).catch(error => {
      this.ttsError = error instanceof Error ? error.message : String(error);
    });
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
                  <strong>{{voice.name}}</strong> · {{voice.region}} · {{voice.locale}}
                  <div class="explaination">
                    {{voice.gender === 'female' ? i18n.texts.pages.preferences.rastrox_tts_female : (voice.gender === 'male' ? i18n.texts.pages.preferences.rastrox_tts_male : i18n.texts.pages.preferences.rastrox_tts_gender_unverified)}}
                    · {{voice.quality}}
                  </div>
                  <div class="explaination">
                    @if (voice.source === 'android') {
                      {{voice.requiresNetwork ? i18n.texts.pages.preferences.rastrox_tts_android_online : i18n.texts.pages.preferences.rastrox_tts_android_offline}}
                    } @else {
                      {{i18n.texts.pages.preferences.rastrox_tts_local}} · {{voice.license}}
                    }
                    · {{i18n.texts.pages.preferences.rastrox_tts_source}}: {{voice.attribution}}
                  </div>
                </div>
              </ion-radio>
              <div class="tts-voice-buttons">
                @if (voice.source === 'rastrox' && !voice.installed) {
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
                  @if (voice.source === 'rastrox' && voice.id !== ttsSelectedVoice) {
                    <ion-button size="small" fill="clear" color="medium" [disabled]="ttsBusy" (click)="removeTtsVoice(voice)">
                      {{i18n.texts.pages.preferences.rastrox_tts_delete}}
                    </ion-button>
                  }
                }
              </div>
              @if (voice.nonCommercialOnly) {
                <div class="explaination">{{i18n.texts.pages.preferences.rastrox_tts_license_note}}</div>
              }
              @if (!voice.canInstall && !voice.installed && voice.source === 'rastrox') {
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
        lang_path = UPSTREAM / "src" / "assets" / "i18n" / f"{lang}.68.json"
        if not lang_path.is_file():
            raise SystemExit(f"No se encontró el archivo de idioma TTS: {lang_path}")
        data = json.loads(lang_path.read_text(encoding="utf-8"))
        page = data.setdefault("pages", {}).setdefault("preferences", {})
        for key, value in values.items():
            if key in page and page[key] != value:
                raise SystemExit(f"Conflicto de traducción TTS en {lang}: {key}")
        merged = {**page, **values}
        menu = data.setdefault("menu", {})
        menu_values = RastroX_NAV_MENU_TRANSLATIONS[lang]
        menu_changed = any(menu.get(key) != value for key, value in menu_values.items())
        if merged != page or menu_changed:
            page.update(values)
            menu.update(menu_values)
            lang_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")



def install_rastrox_menu_shortcuts() -> None:
    menu = "src/app/components/menus/global-menu/menu.component.html"
    anchor = "  @if (liveGroups.length === 0 && !isAnonymous) {"
    shortcuts = """  <div class="menu-section" id="section-rastrox-shortcuts">
    <div class="menu-section-header no-separator-before">
      <ion-icon name="compass" class="left-icon"></ion-icon>
      <div class="section-title">{{i18n.texts.menu.rastrox_section_title}}</div>
    </div>
    <div class="menu-item" role="button" tabindex="0"
      (click)="goTo('/rastrox-destinations'); close();"
      (keydown.enter)="goTo('/rastrox-destinations'); close();"
      (keydown.space)="$event.preventDefault(); goTo('/rastrox-destinations'); close();">
      <ion-icon name="map" class="left-icon"></ion-icon>
      <div class="item-title-container"><div class="item-title">{{i18n.texts.menu.rastrox_places}}</div></div>
    </div>
    <div class="menu-item" role="button" tabindex="0"
      (click)="goTo('/rastrox-trips'); close();"
      (keydown.enter)="goTo('/rastrox-trips'); close();"
      (keydown.space)="$event.preventDefault(); goTo('/rastrox-trips'); close();">
      <ion-icon name="car" class="left-icon"></ion-icon>
      <div class="item-title-container"><div class="item-title">{{i18n.texts.menu.rastrox_trips}}</div></div>
    </div>
    <div class="menu-item" role="button" tabindex="0"
      (click)="goTo('/trails/all-collections'); close();"
      (keydown.enter)="goTo('/trails/all-collections'); close();"
      (keydown.space)="$event.preventDefault(); goTo('/trails/all-collections'); close();">
      <ion-icon name="albums" class="left-icon"></ion-icon>
      <div class="item-title-container"><div class="item-title">{{i18n.texts.menu.rastrox_collections}}</div></div>
    </div>
    <div class="menu-item" role="button" tabindex="0"
      (click)="goTo('/rastrox-settings'); close();"
      (keydown.enter)="goTo('/rastrox-settings'); close();"
      (keydown.space)="$event.preventDefault(); goTo('/rastrox-settings'); close();">
      <ion-icon name="settings" class="left-icon"></ion-icon>
      <div class="item-title-container"><div class="item-title">{{i18n.texts.menu.rastrox_settings}}</div></div>
    </div>
  </div>

"""
    replace_once(menu, anchor, shortcuts + anchor)


def install_intermediate_theme() -> None:
    replace_once(
        "src/app/services/preferences/preferences.ts",
        "export type ThemeType = 'DARK' | 'LIGHT' | 'SYSTEM';",
        "export type ThemeType = 'DARK' | 'LIGHT' | 'INTERMEDIATE' | 'SYSTEM';",
    )
    replace_once(
        "src/app/services/preferences/preferences.service.ts",
        "  private readonly _systemTheme: 'DARK' | 'LIGHT';",
        "  private _systemTheme: 'DARK' | 'LIGHT';\n"
        "  private readonly _systemThemeMedia: MediaQueryList;\n"
        "  private readonly _systemThemeListener: (event: MediaQueryListEvent) => void;",
    )
    replace_once(
        "src/app/services/preferences/preferences.service.ts",
        "    this._systemTheme = (globalThis.matchMedia('(prefers-color-scheme: dark)').matches) ? 'DARK' : 'LIGHT';",
        "    this._systemThemeMedia = globalThis.matchMedia('(prefers-color-scheme: dark)');\n"
        "    this._systemTheme = this._systemThemeMedia.matches ? 'DARK' : 'LIGHT';",
    )
    replace_once(
        "src/app/services/preferences/preferences.service.ts",
        "    this._computed$ = new BehaviorSubject<ComputedPreferences>(this.compute(this._prefs$.value));",
        "    this._computed$ = new BehaviorSubject<ComputedPreferences>(this.compute(this._prefs$.value));\n"
        "    this._systemThemeListener = event => {\n"
        "      this._systemTheme = event.matches ? 'DARK' : 'LIGHT';\n"
        "      if (this._prefs$.value.theme === 'SYSTEM') this._prefs$.next(this._prefs$.value);\n"
        "    };\n"
        "    this._systemThemeMedia.addEventListener('change', this._systemThemeListener);",
    )
    replace_once(
        "src/app/services/preferences/preferences.service.ts",
        "    this.subscription?.unsubscribe();",
        "    this.subscription?.unsubscribe();\n"
        "    this._systemThemeMedia.removeEventListener('change', this._systemThemeListener);",
    )
    replace_once(
        "src/app/services/preferences/preferences.service.ts",
        "      globalThis.document.body.classList.remove('dark-theme', 'light-theme');\n"
        "      const theme = computed.theme === 'SYSTEM' ? this._systemTheme : computed.theme;\n"
        "      globalThis.document.body.classList.add(theme.toLowerCase() + '-theme');\n"
        "      document.documentElement.style.colorScheme = theme;",
        "      globalThis.document.body.classList.remove('dark-theme', 'light-theme', 'intermediate-theme');\n"
        "      const theme = computed.theme === 'SYSTEM' ? this._systemTheme : computed.theme;\n"
        "      globalThis.document.body.classList.add(theme.toLowerCase() + '-theme');\n"
        "      document.documentElement.style.colorScheme = theme === 'DARK' ? 'dark' : 'light';",
    )
    replace_once(
        "src/app/services/preferences/preferences.service.ts",
        "      case 'LIGHT': return 'LIGHT';\n"
        "      default: return this._systemTheme;",
        "      case 'LIGHT': return 'LIGHT';\n"
        "      case 'INTERMEDIATE': return 'LIGHT';\n"
        "      default: return this._systemTheme;",
    )
    replace_once(
        "src/app/pages/preferences/preferences.page.html",
        "          <ion-segment-button value=\"DARK\">",
        "          <ion-segment-button value=\"INTERMEDIATE\" layout=\"icon-top\">\n"
        "            <ion-icon name=\"partly-sunny\"></ion-icon>\n"
        "            <ion-label>{{i18n.texts.pages.preferences.rastrox_theme_intermediate}}</ion-label>\n"
        "          </ion-segment-button>\n"
        "          <ion-segment-button value=\"DARK\" layout=\"icon-top\">",
    )
    replace_once(
        "src/app/pages/preferences/preferences.page.html",
        "          <ion-segment-button value=\"SYSTEM\">",
        "          <ion-segment-button value=\"SYSTEM\" layout=\"icon-top\">",
    )
    replace_once(
        "src/app/pages/preferences/preferences.page.html",
        "        <ion-segment [value]=\"preferences.preferences.theme\" mode=\"ios\"",
        "        <ion-segment aria-label=\"Tema visual\" [value]=\"preferences.preferences.theme\" mode=\"ios\"",
    )
    replace_once(
        "src/global.scss",
        '@use "style/accessibility.scss";',
        '@use "style/accessibility.scss";\n@use "style/rastrox-theme.scss";',
    )



def install_rastrox_privacy_notice() -> None:
    assets = UPSTREAM / "src" / "assets"
    assets.mkdir(parents=True, exist_ok=True)
    notices = {
        "es": "<!-- RASTROX_PILOT_PRIVACY_NOTICE -->\n<h2>Aviso de privacidad de RastroX — versión piloto</h2>\n<p><strong>Este aviso describe el comportamiento técnico de la versión piloto de RastroX.</strong> No sustituye una política de privacidad definitiva ni constituye una declaración de conformidad legal. Antes de distribuir la aplicación públicamente se deben completar y verificar la identidad y los datos de contacto del responsable del tratamiento, las bases jurídicas, los plazos de conservación y los derechos aplicables.</p>\n\n<h2>Datos que se procesan en el dispositivo</h2>\n<p>RastroX está configurado para trabajar principalmente en el dispositivo. Los recorridos y actividades pueden contener posición GPS, fecha y hora, altitud, velocidad, rumbo y precisión estimada. Los lugares guardados, rutas, preferencias, fotos y metadatos asociados se conservan en el almacenamiento privado de la aplicación. La importación de GPX, TCX, FIT, KML y KMZ se procesa localmente.</p>\n<p>El permiso de ubicación se solicita cuando el usuario utiliza una función que la necesita. Al iniciar una grabación o navegación, Android puede mantener un servicio de ubicación en primer plano con una notificación visible, incluso con la pantalla apagada. La sesión debe pausarse o finalizarse desde los controles de RastroX. Esta versión no solicita permiso de ubicación permanente <code>ACCESS_BACKGROUND_LOCATION</code>.</p>\n<p>La cámara o el selector de archivos solo se utilizan cuando el usuario elige añadir una foto o importar/exportar archivos. Las notificaciones se utilizan para informar del seguimiento GPS en curso.</p>\n\n<h2>Operaciones online opcionales</h2>\n<p>RastroX no sincroniza automáticamente la biblioteca, las actividades ni la ubicación con un servidor RastroX. Las peticiones web genéricas y la sincronización en segundo plano están desactivadas. Los mapas muestran únicamente teselas ya almacenadas o importadas por el usuario; cuando falta una tesela se intenta mostrar una de menor zoom desde la caché local. Los mapas pueden solicitar teselas raster de OpenStreetMap bajo demanda cuando el usuario abre o desplaza un mapa y hay conexión. El proveedor puede recibir la dirección IP, la hora de solicitud y los identificadores de tesela del área visualizada; la atribución de OpenStreetMap se muestra en el mapa. RastroX no realiza descargas masivas ni precarga automática. Sin conexión, solo se muestran teselas disponibles en caché o mapas importados por el usuario.</p>\n<ul>\n<li><strong>Planificación de viajes:</strong> solo después de activar la opción correspondiente y confirmar el envío, la aplicación puede enviar el texto de origen y destino, coordenadas, consultas de lugares y datos de contexto necesarios para calcular rutas o recomendaciones a los proveedores externos seleccionados. Según la configuración, pueden intervenir OpenRouteService, OSRM, Photon, Overpass, Tavily y proveedores de IA (OpenAI, Gemini, DeepSeek, Groq, OpenRouter o Cerebras). Cada proveedor recibe la solicitud que necesita para prestar esa función y puede tratarla conforme a sus propias condiciones y políticas. Las credenciales que el usuario configura se protegen mediante Android Keystore en el dispositivo.</li>\n<li><strong>Recálculo automático por calles:</strong> es opcional y requiere que el usuario lo active expresamente durante una navegación de ruta. Cuando se confirma un desvío y la precisión GPS es suficiente, la aplicación puede enviar una posición puntual actual y el destino a Overpass de OpenStreetMap para verificar la vía más cercana, y a OpenRouteService para calcular una alternativa. La posición no se transmite de forma continua. Si la vía más cercana es un sendero, una huella, un track, un acceso privado o un tipo no confirmado, se conserva la ruta actual y no se recalcula. Requiere Internet y una clave de OpenRouteService.</li>\n<li><strong>Descarga de una voz:</strong> si el usuario elige descargar un modelo de voz, el dispositivo solicita los archivos al origen indicado en el catálogo de voces (por ejemplo, GitHub o Hugging Face). El servidor de descarga puede recibir la dirección IP y los metadatos técnicos habituales de la conexión. La posición GPS, los recorridos y los destinos no se adjuntan a la descarga. El modelo se verifica mediante SHA-256 y, una vez instalado, la síntesis se ejecuta localmente.</li>\n</ul>\n<p>Los servicios externos pueden registrar direcciones IP, hora de solicitud, datos técnicos y el contenido enviado para prestar sus servicios. Antes de activar una operación online, revisá qué proveedor está configurado y sus condiciones.</p>\n\n<h2>Almacenamiento, exportación y eliminación</h2>\n<p>Los datos locales permanecen en el almacenamiento privado de RastroX hasta que el usuario los elimine, borre los datos de la aplicación o desinstale la aplicación. El backup automático de Android está desactivado para reducir la exposición de recorridos y ubicaciones; la transferencia entre dispositivos puede depender del fabricante. Exportá los recorridos y archivos importantes antes de borrar datos, desinstalar o cambiar de teléfono.</p>\n<p>Esta descripción no afirma que todos los datos locales estén cifrados. La protección del almacenamiento y de los datos sensibles debe seguir evaluándose conforme a OWASP MASVS antes de una distribución pública.</p>\n\n<h2>Responsable y contacto</h2>\n<p>La identidad legal del responsable de RastroX, su domicilio y un canal de contacto específico deben confirmarse con el titular del proyecto antes de publicar la aplicación. No se inventan esos datos en este aviso piloto.</p>\n",
        "en": "<!-- RASTROX_PILOT_PRIVACY_NOTICE -->\n<h2>RastroX privacy notice — pilot version</h2>\n<p><strong>This notice describes the technical behavior of the RastroX pilot build.</strong> It is not a final legal privacy policy or a claim of legal compliance. Before public distribution, the data controller's identity and contact details, legal bases, retention periods and applicable user rights must be completed and verified.</p>\n\n<h2>Data processed on the device</h2>\n<p>RastroX is configured to work primarily on the device. Recorded activities and tracks may contain GPS location, date and time, altitude, speed, heading and estimated accuracy. Saved places, routes, preferences, photos and associated metadata are kept in the application's private storage. GPX, TCX, FIT, KML and KMZ imports are processed locally.</p>\n<p>Location permission is requested when the user starts a feature that needs it. When recording or navigation starts, Android may keep a foreground location service with a visible notification, including while the screen is off. The session should be paused or stopped using RastroX controls. This version does not request the permanent <code>ACCESS_BACKGROUND_LOCATION</code> permission.</p>\n<p>The camera or file picker is used only when the user chooses to add a photo or import/export files. Notifications inform the user about an active GPS session.</p>\n\n<h2>Optional online operations</h2>\n<p>RastroX does not automatically synchronize the library, activities or location with an RastroX server. Generic web requests and background synchronization are disabled. Maps display only tiles already stored or imported by the user; when a tile is missing, the app tries a lower-zoom tile from the local cache. Maps may request OpenStreetMap raster tiles on demand when the user opens or moves a map while connected. The tile provider may receive the IP address, request time and tile identifiers for the viewed area; OpenStreetMap attribution is displayed on the map. RastroX does not perform bulk tile downloads or automatic prefetching. Offline, only cached tiles or maps imported by the user are displayed.</p>\n<ul>\n<li><strong>Trip planning:</strong> only after enabling the feature and confirming the transfer, the app may send origin/destination text, coordinates, place searches and the context needed to calculate routes or recommendations to the selected external providers. Depending on settings, these may include OpenRouteService, OSRM, Photon, Overpass, Tavily and AI providers (OpenAI, Gemini, DeepSeek, Groq, OpenRouter or Cerebras). Each provider receives the request needed to provide its service and may process it under its own terms and privacy policy. User-configured credentials are protected with Android Keystore on the device.</li>\n<li><strong>Automatic street-only route recalculation:</strong> this is optional and must be explicitly enabled by the user during route navigation. When a deviation is confirmed and GPS accuracy is sufficient, the app may send one current GPS position and the destination to OpenStreetMap Overpass to verify the nearest way, and to OpenRouteService to calculate an alternative. Location is not transmitted continuously. If the nearest way is a trail, path, track, private access or an unconfirmed type, the current route is kept and no recalculation is performed. This requires an Internet connection and an OpenRouteService API key.</li>\n<li><strong>Voice model download:</strong> when the user chooses to download a voice model, the device requests files from the source listed in the voice catalogue (for example, GitHub or Hugging Face). The download host may receive the IP address and normal technical connection metadata. GPS location, tracks and saved destinations are not attached to the download. The model is SHA-256 verified and speech synthesis runs locally after installation.</li>\n</ul>\n<p>External providers may log IP addresses, request times, technical details and submitted content to operate their services. Before enabling an online operation, review the selected provider and its terms.</p>\n\n<h2>Storage, export and deletion</h2>\n<p>Local data remains in RastroX private storage until the user deletes it, clears app data or uninstalls the app. Android automatic backup is disabled to reduce exposure of tracks and location data; device-to-device transfer behavior may vary by manufacturer. Export important routes and files before clearing data, uninstalling or changing phones.</p>\n<p>This notice does not claim that all local data is encrypted. Storage and sensitive-data protections must continue to be assessed against OWASP MASVS before public distribution.</p>\n\n<h2>Controller and contact</h2>\n<p>The legal identity of the RastroX data controller, its address and a dedicated contact channel must be confirmed with the project owner before public release. Those details are not invented in this pilot notice.</p>\n",
    }
    # The upstream serves one HTML file per UI locale. Do not leave a legacy
    # Trailence privacy document in another language; until a human translation is
    # reviewed, serve the RastroX English pilot notice with an explicit language note.
    for lang, message in {
        "de": "Dieser Pilot-Datenschutzhinweis ist derzeit nur auf Englisch und Spanisch verfügbar. Die folgende englische Fassung beschreibt RastroX.",
        "fr": "Cet avis de confidentialité pilote est actuellement disponible en anglais et en espagnol uniquement. La version anglaise suivante décrit RastroX.",
        "it": "Questa informativa pilota è attualmente disponibile solo in inglese e spagnolo. La seguente versione inglese descrive RastroX.",
        "pt": "Este aviso de privacidade piloto está disponível atualmente apenas em inglês e espanhol. A versão inglesa a seguir descreve o RastroX.",
    }.items():
        notices[lang] = (
            '<!-- RASTROX_PILOT_PRIVACY_NOTICE -->\n'
            f'<p><strong>{message}</strong></p>\n'
            + notices["en"].replace("<!-- RASTROX_PILOT_PRIVACY_NOTICE -->\n", "", 1)
        )

    for lang, html in notices.items():
        target = assets / f"privacy-policy.3.{lang}.html"
        current = target.read_text(encoding="utf-8") if target.is_file() else ""
        if current != html:
            target.write_text(html, encoding="utf-8")
            print(f"Aviso de privacidad RastroX actualizado: {target.name}")

    replace_once(
        "src/app/pages/privacy-policy/privacy-policy.page.ts",
        "import { distinctUntilChanged } from 'rxjs';",
        "import { catchError, distinctUntilChanged, of } from 'rxjs';",
    )
    replace_once(
        "src/app/pages/privacy-policy/privacy-policy.page.ts",
        """        this.injector.get(HttpClient).get(environment.assetsUrl + '/privacy-policy.3.' + lang + '.html', {responseType: 'text'})
        .subscribe(html => {""",
        """        this.injector.get(HttpClient).get(environment.assetsUrl + '/privacy-policy.3.' + lang + '.html', {responseType: 'text'}).pipe(
          catchError(() => this.injector.get(HttpClient).get(environment.assetsUrl + '/privacy-policy.3.en.html', {responseType: 'text'})),
          catchError(() => of('<h2>Privacy notice unavailable</h2><p>The privacy notice could not be loaded. Do not use optional online features until it is available.</p>')),
        ).subscribe(html => {""",
    )


def install_android_security_baseline() -> None:
    # The build overlays a distribution flavor after bootstrap. Apply the same
    # permission/component rules to every source manifest so no overlay restores
    # broad permissions or drops the navigation foreground service.
    manifests = [
        "android/app/src/main/AndroidManifest.xml",
        "android/environments/fdroid/app/src/main/AndroidManifest.xml",
        "android/environments/playstore/app/src/main/AndroidManifest.xml",
        "android/environments/appgallery/app/src/main/AndroidManifest.xml",
    ]
    for manifest in manifests:
        if not (UPSTREAM / manifest).is_file():
            continue
        replace_once(
            manifest,
            'android:allowBackup="true"',
            'android:allowBackup="false"',
        )
        replace_once(
            manifest,
            '    <uses-permission android:name="android.permission.ACCESS_BACKGROUND_LOCATION" />\n',
            "",
        )
        replace_once(
            manifest,
            '    <uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n',
            "",
        )
        replace_once(
            manifest,
            '    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />',
            '    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="28" />',
        )
        replace_once(
            manifest,
            '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />',
            '    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />',
        )
        replace_once(
            manifest,
            """      <service
        android:name="org.trailence.geolocation.BackgroundGeolocationService"
        android:enabled="true"
        android:exported="true"
        android:foregroundServiceType="location" />""",
            """      <service
        android:name="org.trailence.geolocation.BackgroundGeolocationService"
        android:enabled="true"
        android:exported="false"
        android:foregroundServiceType="location" />""",
        )
        insert_before_once(
            manifest,
            """      <service
        android:name="org.trailence.geolocation.BackgroundGeolocationService""",
            "android:name=\"org.trailence.routing.RastroxNavigationService\"",
            """      <service
        android:name="org.trailence.routing.RastroxNavigationService"
        android:enabled="true"
        android:exported="false"
        android:foregroundServiceType="location" />
""",
        )
        manifest_text = (UPSTREAM / manifest).read_text(encoding="utf-8")
        receiver_before = '<receiver android:name="org.trailence.InstallReceiver" />'
        receiver_after = '<receiver android:name="org.trailence.InstallReceiver" android:exported="false" />'
        if receiver_before in manifest_text:
            replace_once(manifest, receiver_before, receiver_after)
        elif receiver_after not in manifest_text:
            # Flavors that ship a no-op updater may omit the receiver entirely.
            # Do not add an unused broadcast entry or fail on its absence.
            pass

    # Flavor overlays are copied over android/ during APK packaging. Keep their
    # package id and launcher label aligned with the RastroX application identity.
    for flavor in ("fdroid", "playstore", "appgallery"):
        flavor_gradle = f"android/environments/{flavor}/app.gradle"
        if (UPSTREAM / flavor_gradle).is_file():
            gradle_content = (UPSTREAM / flavor_gradle).read_text(encoding="utf-8")
            if "appId = 'org.rastrox.app'" not in gradle_content:
                replace_once(flavor_gradle, "appId = 'trailence.org'", "appId = 'org.rastrox.app'")

        flavor_strings = f"android/environments/{flavor}/app/src/main/res/values/strings.xml"
        if (UPSTREAM / flavor_strings).is_file():
            tree = ET.parse(UPSTREAM / flavor_strings)
            root = tree.getroot()
            values = {node.get("name"): node for node in root.findall("string")}
            required_values = {
                "app_name": "RastroX",
                "title_activity_main": "RastroX",
                "package_name": "org.rastrox.app",
                "custom_url_scheme": "org.rastrox.app",
            }
            missing_values = set(required_values) - values.keys()
            if missing_values:
                raise SystemExit(
                    f"Faltan recursos de identidad en {flavor_strings}: {', '.join(sorted(missing_values))}"
                )
            changed = False
            for name, value in required_values.items():
                if values[name].text != value:
                    values[name].text = value
                    changed = True
            if changed:
                tree.write(UPSTREAM / flavor_strings, encoding="utf-8", xml_declaration=True)
                print(f"Identidad RastroX aplicada a {flavor_strings}")

    for security_config in [
        "android/app/src/main/res/xml/network_security_config.xml",
        "android/environments/fdroid/app/src/main/res/xml/network_security_config.xml",
        "android/environments/playstore/app/src/main/res/xml/network_security_config.xml",
        "android/environments/appgallery/app/src/main/res/xml/network_security_config.xml",
    ]:
        if (UPSTREAM / security_config).is_file():
            replace_once(
                security_config,
                """<network-security-config>
  <domain-config cleartextTrafficPermitted="false">""",
                """<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="false">""",
            )

    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        "    WebView.setWebContentsDebuggingEnabled(true);",
        "    WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);",
    )
    replace_once(
        "src/app/components/menus/global-menu/menu.component.scss",
        "    min-height: 34px;",
        "    min-height: 48px;",
    )
    replace_once(
        "src/app/components/menus/global-menu/menu.component.scss",
        "  min-height: 36px;",
        "  min-height: 48px;",
    )
    replace_once(
        "src/app/app.component.scss",
        "  min-height: 44px;",
        "  min-height: 48px;",
    )


def install_android_plugin() -> None:
    replace_once(
        "android/app/src/main/java/org/trailence/MainActivity.java",
        "    registerPlugin(CameraPlugin.class);",
        "    registerPlugin(CameraPlugin.class);\n    registerPlugin(org.trailence.RastroXTtsPlugin.class);",
    )
    replace_once(
        "android/app/build.gradle",
        "    implementation project(':capacitor-android')",
        """    implementation project(':capacitor-android')
    implementation "org.apache.commons:commons-compress:1.28.0"
    implementation "commons-io:commons-io:2.20.0"
    implementation "commons-codec:commons-codec:1.19.0"
""",
    )


def install_trace_completion_summary() -> None:
    """Expose a summary only after the recorder has persisted a non-empty Trail."""
    relative_path = "src/app/services/trace-recorder/trace-recorder.service.ts"
    replace_once(
        relative_path,
        "import { BehaviorSubject, EMPTY, Observable, Subscription, catchError, combineLatest, concat, defaultIfEmpty, first, firstValueFrom, from, map, of, skip, switchMap, takeLast, tap, throwError, timeout, timer } from 'rxjs';",
        "import { BehaviorSubject, EMPTY, Observable, Subject, Subscription, catchError, combineLatest, concat, defaultIfEmpty, first, firstValueFrom, from, map, of, skip, switchMap, takeLast, tap, throwError, timeout, timer } from 'rxjs';",
    )
    replace_once(
        relative_path,
        """const logger = getLogger('trace-recorder.service');

type TableEntry =""",
        """const logger = getLogger('trace-recorder.service');

export interface RastroxSavedTraceSummary {
  trail: Trail;
  distanceMeters: number;
  durationSeconds: number;
  movingTimeSeconds: number;
}

// Moving time is estimated from recorded point intervals. Long gaps and
// near-stationary GPS drift are excluded; this is not a sensor measurement.
function rastroxMovingTimeSeconds(track: Track): number {
  let movingMilliseconds = 0;
  for (const segment of track.segments) {
    const points = segment.points;
    for (let index = 1; index < points.length; index++) {
      const previous = points[index - 1];
      const point = points[index];
      if (previous.time === undefined || point.time === undefined) continue;
      const elapsedMilliseconds = point.time - previous.time;
      const distanceMeters = point.distanceFromPreviousPoint;
      if (!Number.isFinite(elapsedMilliseconds) || elapsedMilliseconds <= 0 || elapsedMilliseconds > 30000) continue;
      if (!Number.isFinite(distanceMeters)) continue;
      const speedMetersPerSecond = distanceMeters / (elapsedMilliseconds / 1000);
      if (speedMetersPerSecond >= 0.6 && speedMetersPerSecond <= 55) movingMilliseconds += elapsedMilliseconds;
    }
  }
  return movingMilliseconds / 1000;
}

type TableEntry =""",
    )
    replace_once(
        relative_path,
        "  private _rotateMode?: RotateMode;\n",
        "  private _rotateMode?: RotateMode;\n  public readonly rastroxLastSaved$ = new Subject<RastroxSavedTraceSummary>();\n",
    )
    replace_once(
        relative_path,
        "    this.stopRecording(recording);\n    void this.rastroxNavigation.stop().catch(error => logger.warn('Could not stop voice guidance', error));\n    logger.info('Recording stopped');",
        "    this.stopRecording(recording);\n    void this.rastroxNavigation.stop().catch(error => logger.warn('Could not stop voice guidance', error));\n    const stoppedAt = Date.now();\n    logger.info('Recording stopped');",
    )
    replace_once(
        relative_path,
        "      tap(() => this.clearTable()),",
        """      tap(savedTrail => {
        if (savedTrail) {
          const startDate = recording.trail.date ?? recording.track.metadata.startDate;
          const durationSeconds = typeof startDate === 'number' && Number.isFinite(startDate)
            ? Math.max(0, (stoppedAt - startDate) / 1000)
            : Math.max(0, (recording.track.metadata.duration ?? 0) / 1000);
          this.rastroxLastSaved$.next({
            trail: savedTrail,
            distanceMeters: Math.max(0, recording.track.metadata.distance),
            durationSeconds,
            movingTimeSeconds: rastroxMovingTimeSeconds(recording.track),
          });
        }
      }),
      tap(() => this.clearTable()),""",
    )

def install_brouter_hint_adapter() -> None:
    source = ROOT / "upstream-customizations" / "brouter" / "brouter-core" / "src" / "main" / "java" / "btools" / "router" / "RastroxVoiceHintAdapter.java"
    target = ROOT / "upstream" / "brouter" / "brouter-core" / "src" / "main" / "java" / "btools" / "router" / "RastroxVoiceHintAdapter.java"
    if not source.is_file():
        raise SystemExit(f"Falta el adaptador de indicaciones BRouter: {source}")
    if not target.parent.is_dir():
        raise SystemExit("No se encontró el módulo BRouter; inicializá los submódulos primero.")
    target.parent.mkdir(parents=True, exist_ok=True)
    if not target.is_file() or target.read_bytes() != source.read_bytes():
        shutil.copy2(source, target)
        print("Adaptador de maniobras BRouter instalado.")


def main() -> None:
    if not (UPSTREAM / "package.json").is_file():
        raise SystemExit("No se encontró upstream/trailence-front; ejecutá bootstrap primero.")
    install_intermediate_theme()
    install_tts_preferences()
    install_rastrox_menu_shortcuts()
    install_rastrox_privacy_notice()
    install_android_security_baseline()
    install_android_plugin()
    install_trace_completion_summary()
    install_brouter_hint_adapter()


if __name__ == "__main__":
    main()
