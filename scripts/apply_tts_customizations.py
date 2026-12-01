#!/usr/bin/env python3
"""Install the integrated RastroX TTS preferences and BRouter hint adapter."""

from pathlib import Path
import json
import shutil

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
    if after in current:
        return
    count = current.count(before)
    if count != 1:
        raise SystemExit(
            f"Conflicto de personalización en {relative_path}: "
            f"texto original={count}, texto RastroX=0."
        )
    path.write_text(current.replace(before, after, 1), encoding="utf-8")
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
    install_android_plugin()
    install_brouter_hint_adapter()


if __name__ == "__main__":
    main()
