import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
THEME_FILE = ROOT / "upstream-customizations/trailence/src/style/rastrox-theme.scss"
APP_SHELL_SCSS = ROOT / "upstream-customizations/trailence/src/app/app.component.scss"
APP_SHELL_HTML = ROOT / "upstream-customizations/trailence/src/app/app.component.html"
APP_SHELL_TS = ROOT / "upstream-customizations/trailence/src/app/app.component.ts"
CUSTOMIZER = ROOT / "scripts/apply_tts_customizations.py"
BRANDING_CUSTOMIZER = ROOT / "scripts/apply_upstream_customizations.py"
LAUNCH_BASELINE = ROOT / "scripts/validate_android_launch_baseline.py"
BUILD_SCRIPT = ROOT / "scripts/rastrox.sh"
HUB_HTML = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox/rastrox.page.html"
HUB_SCSS = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox/rastrox.page.scss"
HUB_TS = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox/rastrox.page.ts"
SETTINGS_HTML = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-settings/rastrox-settings.page.html"
SETTINGS_SCSS = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-settings/rastrox-settings.page.scss"
SETTINGS_TS = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-settings/rastrox-settings.page.ts"
TRIPS_HTML = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-trips/rastrox-trips.page.html"
TRIPS_TS = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-trips/rastrox-trips.page.ts"
DESTINATIONS_TS = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-destinations/rastrox-destinations.page.ts"
NAVIGATION_TOOL = ROOT / "upstream-customizations/trailence/src/app/components/map/tools/rastrox-navigation-tool.ts"
DESTINATIONS_HTML = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-destinations/rastrox-destinations.page.html"
DESTINATIONS_SCSS = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-destinations/rastrox-destinations.page.scss"
TRIPS_SCSS = ROOT / "upstream-customizations/trailence/src/app/pages/rastrox-trips/rastrox-trips.page.scss"
TRAILS_PAGE_HTML = ROOT / "upstream-customizations/trailence/src/app/pages/trails/trails.page.html"
TRAILS_LIST_HTML = ROOT / "upstream-customizations/trailence/src/app/components/trails-list/trails-list.component.html"
TRAILS_LIST_SCSS = ROOT / "upstream-customizations/trailence/src/app/components/trails-list/trails-list.component.scss"
TRAIL_FILTER_TS = ROOT / "upstream-customizations/trailence/src/app/components/trails-list/filters-popup/filters-popup.component.ts"
TRAIL_FILTER_SCSS = ROOT / "upstream-customizations/trailence/src/app/components/trails-list/filters-popup/filters-popup.component.scss"
OFFLINE_MAPS_TOOL = ROOT / "upstream-customizations/trailence/src/app/components/map/tools/rastrox-offline-maps-tool.ts"
MAP_PACK_IMPORT_TOOL = ROOT / "upstream-customizations/trailence/src/app/components/map/tools/rastrox-import-map-pack-tool.ts"


def _hex_rgb(value: str) -> tuple[float, float, float]:
    value = value.strip()
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", value):
        raise AssertionError(f"Expected #RRGGBB color, got {value!r}")
    return tuple(int(value[i:i + 2], 16) / 255 for i in (1, 3, 5))


def _luminance(value: str) -> float:
    channels = _hex_rgb(value)
    linear = tuple(
        component / 12.92 if component <= 0.04045
        else ((component + 0.055) / 1.055) ** 2.4
        for component in channels
    )
    return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]


def _contrast(first: str, second: str) -> float:
    a, b = _luminance(first), _luminance(second)
    return (max(a, b) + 0.05) / (min(a, b) + 0.05)


def _theme_tokens(source: str, theme: str) -> dict[str, str]:
    match = re.search(rf"\.{re.escape(theme)}\s*\{{([^}}]*)\}}", source, re.DOTALL)
    if not match:
        raise AssertionError(f"Missing .{theme} theme definition")
    return dict(re.findall(r"--([a-zA-Z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;", match.group(1)))


class RastroxThemeContrastTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.theme_source = THEME_FILE.read_text(encoding="utf-8")
        cls.shell_scss = APP_SHELL_SCSS.read_text(encoding="utf-8")
        cls.shell_html = APP_SHELL_HTML.read_text(encoding="utf-8")
        cls.shell_ts = APP_SHELL_TS.read_text(encoding="utf-8")
        cls.customizer = CUSTOMIZER.read_text(encoding="utf-8")
        cls.branding_customizer = BRANDING_CUSTOMIZER.read_text(encoding="utf-8")
        cls.launch_baseline = LAUNCH_BASELINE.read_text(encoding="utf-8")
        cls.build_script = BUILD_SCRIPT.read_text(encoding="utf-8")
        cls.hub_html = HUB_HTML.read_text(encoding="utf-8")
        cls.hub_scss = HUB_SCSS.read_text(encoding="utf-8")
        cls.hub_ts = HUB_TS.read_text(encoding="utf-8")
        cls.settings_html = SETTINGS_HTML.read_text(encoding="utf-8")
        cls.settings_scss = SETTINGS_SCSS.read_text(encoding="utf-8")
        cls.settings_ts = SETTINGS_TS.read_text(encoding="utf-8")
        cls.trips_html = TRIPS_HTML.read_text(encoding="utf-8")
        cls.trips_ts = TRIPS_TS.read_text(encoding="utf-8")
        cls.destinations_ts = DESTINATIONS_TS.read_text(encoding="utf-8")
        cls.navigation_tool = NAVIGATION_TOOL.read_text(encoding="utf-8")
        cls.destinations_html = DESTINATIONS_HTML.read_text(encoding="utf-8")
        cls.destinations_scss = DESTINATIONS_SCSS.read_text(encoding="utf-8")
        cls.trips_scss = TRIPS_SCSS.read_text(encoding="utf-8")
        cls.trails_page_html = TRAILS_PAGE_HTML.read_text(encoding="utf-8")
        cls.trails_list_html = TRAILS_LIST_HTML.read_text(encoding="utf-8")
        cls.trails_list_scss = TRAILS_LIST_SCSS.read_text(encoding="utf-8")
        cls.trail_filter_ts = TRAIL_FILTER_TS.read_text(encoding="utf-8")
        cls.trail_filter_scss = TRAIL_FILTER_SCSS.read_text(encoding="utf-8")
        cls.offline_maps_tool = OFFLINE_MAPS_TOOL.read_text(encoding="utf-8")
        cls.map_pack_import_tool = MAP_PACK_IMPORT_TOOL.read_text(encoding="utf-8")

    def test_all_three_manual_palettes_meet_wcag_aa_for_text_and_controls(self) -> None:
        required = {
            "rastrox-theme-background",
            "rastrox-theme-foreground",
            "rastrox-theme-muted-text",
            "rastrox-theme-surface",
            "rastrox-theme-surface-text",
            "rastrox-theme-primary",
            "rastrox-theme-primary-contrast",
            "rastrox-state-success-text",
            "rastrox-state-warning-text",
            "rastrox-state-danger-text",
            "rastrox-focus-ring",
            "ion-background-color",
            "ion-card-background",
            "ion-text-color",
            "ion-color-primary",
            "ion-color-primary-contrast",
            "ion-color-tertiary",
            "ion-color-tertiary-contrast",
            "ion-color-success",
            "ion-color-success-contrast",
            "ion-color-warning",
            "ion-color-warning-contrast",
            "ion-color-danger",
            "ion-color-danger-contrast",
            "ion-color-medium",
        }
        for theme in ("light-theme", "intermediate-theme", "dark-theme"):
            with self.subTest(theme=theme):
                tokens = _theme_tokens(self.theme_source, theme)
                missing = required - tokens.keys()
                self.assertFalse(missing, f"{theme} lacks {sorted(missing)}")
                self.assertEqual(tokens["ion-background-color"], tokens["rastrox-theme-background"])
                self.assertEqual(tokens["ion-card-background"], tokens["rastrox-theme-surface"])
                self.assertEqual(tokens["ion-text-color"], tokens["rastrox-theme-foreground"])
                self.assertEqual(tokens["ion-color-primary"], tokens["rastrox-theme-primary"])
                self.assertEqual(tokens["ion-color-primary-contrast"], tokens["rastrox-theme-primary-contrast"])
                pairs = {
                    "body text": (tokens["rastrox-theme-foreground"], tokens["rastrox-theme-background"]),
                    "muted text": (tokens["rastrox-theme-muted-text"], tokens["rastrox-theme-background"]),
                    "surface text": (tokens["rastrox-theme-surface-text"], tokens["rastrox-theme-surface"]),
                    "primary action": (tokens["rastrox-theme-primary-contrast"], tokens["rastrox-theme-primary"]),
                    "ionic primary text": (tokens["ion-color-primary"], tokens["rastrox-theme-background"]),
                    "ionic primary action": (tokens["ion-color-primary-contrast"], tokens["ion-color-primary"]),
                    "ionic tertiary text": (tokens["ion-color-tertiary"], tokens["rastrox-theme-background"]),
                    "ionic success text": (tokens["ion-color-success"], tokens["rastrox-theme-background"]),
                    "ionic warning text": (tokens["ion-color-warning"], tokens["rastrox-theme-background"]),
                    "ionic danger text": (tokens["ion-color-danger"], tokens["rastrox-theme-background"]),
                    "ionic muted text": (tokens["ion-color-medium"], tokens["rastrox-theme-background"]),
                    "ionic tertiary action": (tokens["ion-color-tertiary-contrast"], tokens["ion-color-tertiary"]),
                    "ionic success action": (tokens["ion-color-success-contrast"], tokens["ion-color-success"]),
                    "ionic warning action": (tokens["ion-color-warning-contrast"], tokens["ion-color-warning"]),
                    "ionic danger action": (tokens["ion-color-danger-contrast"], tokens["ion-color-danger"]),
                    "success status": (tokens["rastrox-state-success-text"], tokens["rastrox-theme-surface"]),
                    "warning status": (tokens["rastrox-state-warning-text"], tokens["rastrox-theme-surface"]),
                    "danger status": (tokens["rastrox-state-danger-text"], tokens["rastrox-theme-surface"]),
                    "keyboard focus": (tokens["rastrox-focus-ring"], tokens["rastrox-theme-surface"]),
                }
                for label, (foreground, background) in pairs.items():
                    self.assertGreaterEqual(
                        _contrast(foreground, background),
                        4.5,
                        f"{theme} {label} contrast is below WCAG AA",
                    )

    def test_intermediate_theme_has_ionic_surface_tokens(self) -> None:
        tokens = _theme_tokens(self.theme_source, "intermediate-theme")
        self.assertEqual(tokens["ion-background-color"], tokens["rastrox-theme-background"])
        self.assertEqual(tokens["ion-card-background"], tokens["rastrox-theme-surface"])
        self.assertIn("color-scheme: light", self.theme_source)

    def test_navigation_overlay_uses_theme_tokens_not_fixed_palette_colors(self) -> None:
        self.assertIn("--rastrox-theme-surface", self.shell_scss)
        self.assertIn("--rastrox-theme-surface-text", self.shell_scss)
        self.assertIn("--rastrox-state-warning-text", self.shell_scss)
        self.assertNotIn("background: rgba(24, 35, 43, 0.96)", self.shell_scss)
        self.assertIn('role="progressbar"', self.shell_html)
        self.assertIn('aria-live="polite"', self.shell_html)
        self.assertIn('"  min-height: 44px;"', self.customizer)
        self.assertIn('"  min-height: 48px;"', self.customizer)
        self.assertIn("prefers-reduced-motion", self.theme_source)

    def test_theme_selector_keeps_system_and_adds_intermediate_choice(self) -> None:
        self.assertIn("'INTERMEDIATE'", self.customizer)
        self.assertIn("INTERMEDIATE", self.customizer)
        self.assertIn("SYSTEM", self.customizer)
        self.assertIn("rastrox_theme_intermediate", self.customizer)
        self.assertIn("addEventListener('change'", self.customizer)
        self.assertIn("removeEventListener('change'", self.customizer)

    def test_visible_brand_is_consistent_across_app_entry_points(self) -> None:
        self.assertIn("<title>RastroX</title>", self.branding_customizer)
        self.assertIn('<span>RastroX</span>', self.branding_customizer)
        self.assertIn('"short_name": "RastroX"', self.branding_customizer)
        self.assertIn('>RastroX {{versionName}}</div>', self.branding_customizer)

    def test_primary_menu_has_translated_keyboard_accessible_rastrox_shortcuts(self) -> None:
        self.assertIn("def install_rastrox_menu_shortcuts()", self.customizer)
        for key in ("rastrox_places", "rastrox_trips", "rastrox_collections", "rastrox_settings"):
            self.assertIn(key, self.customizer)
        self.assertIn('role="button"', self.customizer)
        self.assertIn('tabindex="0"', self.customizer)
        self.assertIn("(keydown.enter)", self.customizer)
        self.assertIn("(keydown.space)", self.customizer)
        for locale in ('"en": {', '"es": {', '"de": {', '"fr": {', '"it": {', '"pt": {'):
            self.assertIn(locale, self.customizer)

    def test_android_launch_baseline_enforces_minimum_permissions_and_platform_security(self) -> None:
        for value in (
            'android:allowBackup="false"',
            'android.permission.ACCESS_BACKGROUND_LOCATION',
            'android.permission.REQUEST_INSTALL_PACKAGES',
            'android:exported="false"',
            "ApplicationInfo.FLAG_DEBUGGABLE",
            '<base-config cleartextTrafficPermitted="false" />',
            "min-height: 48px;",
        ):
            self.assertIn(value, self.launch_baseline + self.customizer)
        self.assertIn("validate_android_launch_baseline.py", self.build_script)
        self.assertIn("targetSdkVersion", self.launch_baseline)
        self.assertIn("targetSdkVersion:'36'", self.build_script)



    def test_rastrox_settings_exposes_the_shared_four_mode_theme_preference(self) -> None:
        self.assertIn("appearance.preferences.theme", self.settings_html)
        for theme in ("LIGHT", "INTERMEDIATE", "DARK", "SYSTEM"):
            self.assertIn(f'value="{theme}"', self.settings_html)
        self.assertIn("this.appearance.setTheme", self.settings_ts)
        self.assertIn("PreferencesService", self.settings_ts)

    def test_map_controls_use_theme_surfaces_and_accessible_touch_targets(self) -> None:
        self.assertIn("min-width: 48px", self.theme_source)
        self.assertIn("min-height: 48px", self.theme_source)
        self.assertIn("var(--rastrox-theme-surface", self.theme_source)
        self.assertIn("backdrop-filter: blur", self.theme_source)
        self.assertIn("leaflet-control-button", self.theme_source)

    def test_trip_transport_modes_are_descriptive_and_accessible(self) -> None:
        self.assertIn("travel-mode-option", self.trips_html)
        self.assertIn('[attr.aria-pressed]', self.trips_html)
        for mode in ("driving-car", "cycling-regular", "foot-walking", "kayak"):
            self.assertIn(f"selectTravelMode('{mode}')", self.trips_html)

    def test_navigation_choices_use_themable_action_sheets(self) -> None:
        self.assertIn("ActionSheetController", self.navigation_tool)
        self.assertIn("rastrox-navigation-sheet", self.navigation_tool)
        self.assertIn("Comenzar actividad GPS", self.navigation_tool)
        self.assertIn("Navegación en vivo", self.navigation_tool)


    def test_destination_library_uses_cards_and_preserves_primary_actions(self) -> None:
        self.assertIn("saved-advanced-filter-panel", self.destinations_html)
        self.assertIn("destination-card-grid", self.destinations_html)
        self.assertIn('class="destination-card-actions"', self.destinations_html)
        for action in (
            "navigateToDestination(destination)",
            "goToDestination(destination)",
            "editDestination(destination)",
            "deleteDestination(destination)",
            "openGoogleMaps(destination.name",
            "recordFishingVisit(destination)",
        ):
            self.assertIn(action, self.destinations_html)
        self.assertIn("min-height: 48px", self.destinations_scss)
        self.assertIn("grid-template-columns: repeat(2, minmax(0, 1fr))", self.destinations_scss)

    def test_public_place_cards_preserve_geocoding_confirmation_and_save_actions(self) -> None:
        self.assertIn("catalog-card-grid", self.destinations_html)
        self.assertIn("locateCatalogPlace(place)", self.destinations_html)
        self.assertIn("navigateToCoordinates(place.name", self.destinations_html)
        self.assertIn("goToCatalogPlace(place)", self.destinations_html)
        self.assertIn("addCatalogPlace(place)", self.destinations_html)
        self.assertIn("coordinateAccuracy", self.destinations_html)
        self.assertIn("catalog-place-more", self.destinations_scss)

    def test_trip_route_choices_and_place_filters_have_distinct_visual_states(self) -> None:
        self.assertIn("route-option-card", self.trips_html)
        self.assertIn("route-selected-label", self.trips_html)
        self.assertIn("place-filter-panel", self.trips_html)
        self.assertIn("route-option-card.selected-route", self.trips_scss)
        self.assertIn("place-filter-panel", self.trips_scss)


    def test_destination_editor_groups_secondary_fields_and_keeps_save_actions(self) -> None:
        self.assertIn("destination-form-primary", self.destinations_html)
        self.assertIn("destination-form-disclosure", self.destinations_html)
        self.assertIn("destination-editor-content", self.destinations_html)
        self.assertIn("rastrox-destination-editor-modal", self.destinations_html)
        for field in (
            "name", "description", "category", "geographyCountryName", "geographyCountryCode",
            "geographyProvinceName", "geographyDepartment", "geographyLocality", "geographyRegion",
            "activities", "access", "sourceUrl", "personalRating", "personalReview",
            "fishingSpecies", "fishingBait", "fishingConditions", "latitude", "longitude",
        ):
            self.assertIn(f'[(ngModel)]="{field}"', self.destinations_html)
        self.assertIn('(click)="saveDestination()"', self.destinations_html)
        self.assertIn("destination-gps-button", self.destinations_scss)

    def test_fishing_visit_editor_retains_all_measurements_and_field_notes(self) -> None:
        self.assertIn("destination-visit-content", self.destinations_html)
        self.assertIn("rastrox-fishing-visit-modal", self.destinations_html)
        for field in (
            "visitDate", "visitSpecies", "visitBait", "visitWaterLevel",
            "visitConditions", "visitCatchCount", "visitLargestCatchCm", "visitNotes",
        ):
            self.assertIn(f'[(ngModel)]="{field}"', self.destinations_html)
        self.assertIn('(click)="saveFishingVisit()"', self.destinations_html)
        self.assertIn("destination-form-disclosure", self.destinations_html)

    def test_saved_route_library_has_themable_cards_and_modal_surfaces(self) -> None:
        self.assertIn("rastrox-collection-library", self.trails_page_html)
        self.assertIn("rastrox-sort-modal", self.trails_list_html)
        self.assertIn("rastrox-route-filter-modal", self.trail_filter_ts)
        for token in (".trails .trail", ".selection", ".empty-list", "prefers-reduced-motion"):
            self.assertIn(token, self.trails_list_scss)
        self.assertIn(".filter-value", self.trail_filter_scss)

    def test_saved_route_library_loading_and_empty_states_are_contextual(self) -> None:
        self.assertIn("trail-loading-state", self.trails_list_html)
        self.assertIn("trail-skeleton-card", self.trails_list_html)
        self.assertIn("trail-search-indicator", self.trails_list_html)
        for icon in (
            "albums-outline", "share-social-outline", "library-outline",
            "bookmark-outline", "map-outline", "search-outline",
            "funnel-outline", "options-outline",
        ):
            self.assertIn(icon, self.trails_list_html)
        self.assertIn('(click)="enlargeSearchArea($event)"', self.trails_list_html)
        self.assertIn("selectAll($event)", self.trails_list_html)
        self.assertIn("openSelectionMenu($event)", self.trails_list_html)
        self.assertIn("prefers-reduced-motion", self.trails_list_scss)
        self.assertIn("@keyframes rastrox-route-skeleton", self.trails_list_scss)

    def test_ai_provider_settings_use_collapsible_cards_and_preserve_credentials(self) -> None:
        self.assertIn('class="provider-card"', self.settings_html)
        self.assertIn('class="provider-card-summary"', self.settings_html)
        self.assertIn('class="provider-card-content"', self.settings_html)
        self.assertIn('configured(provider.id)', self.settings_html)
        self.assertIn('[(ngModel)]="priority[provider.id]"', self.settings_html)
        self.assertIn('[(ngModel)]="models[provider.id]"', self.settings_html)
        for credential in (
            "openRouterApiKey", "geminiApiKey", "groqApiKey", "cerebrasApiKey",
            "deepSeekApiKey", "openAiApiKey",
        ):
            self.assertIn(f'[(ngModel)]="keys.{credential}"', self.settings_html)
        self.assertIn('(click)="save()"', self.settings_html)
        self.assertIn('(click)="clear()"', self.settings_html)
        self.assertIn('role="status"', self.settings_html)
        self.assertIn('role="alert"', self.settings_html)
        self.assertIn("position: sticky", self.settings_scss)
        self.assertIn(".provider-card-summary:focus-visible", self.settings_scss)
        self.assertIn("prefers-reduced-motion", self.settings_scss)


    def test_offline_maps_status_distinguishes_visual_tiles_from_brouter_regions(self) -> None:
        self.assertIn("Estado y preparación offline", self.offline_maps_tool)
        self.assertIn("RastroxBRouterService", self.offline_maps_tool)
        self.assertIn("getStatus()", self.offline_maps_tool)
        self.assertIn("segmentsInstalled", self.offline_maps_tool)
        self.assertIn("region.dataDate", self.offline_maps_tool)
        self.assertIn("escapeHtml", self.offline_maps_tool)
        self.assertIn("inventariar con fiabilidad paquetes o regiones instaladas", self.offline_maps_tool)
        self.assertIn("no contacta proveedores", self.offline_maps_tool)
        self.assertIn("rastrox-offline-maps-alert", self.offline_maps_tool + self.theme_source)
        self.assertIn("result.layerName", self.map_pack_import_tool)
        self.assertIn("Importar cartografía base", self.offline_maps_tool)
        self.assertIn("Importar datos de ruteo outdoor", self.offline_maps_tool)


    def test_live_navigation_prioritizes_turn_cues_and_exposes_gps_and_activity_metrics(self) -> None:
        self.assertIn("PRÓXIMA INDICACIÓN", self.shell_html)
        self.assertIn("navigationCueText", self.shell_html)
        self.assertIn("navigationGpsStatusText", self.shell_html)
        self.assertIn("navigationSpeedText", self.shell_html)
        self.assertIn("navigationAlertText", self.shell_html)
        self.assertIn("navigationAlertText", self.shell_ts)
        self.assertIn("navigationDistanceCoveredText", self.shell_html)
        self.assertIn("navigationMovingTimeText", self.shell_html)
        for state in ("waiting-route-start", "gps-disabled", "gps-low-accuracy", "arrived"):
            self.assertIn(state, self.shell_html + self.shell_ts)
        self.assertIn("status.currentFixTimestampMs", self.shell_ts)
        self.assertIn("status.gpsAccuracyMeters", self.shell_ts)
        self.assertIn("min-height: 48px", self.shell_scss)
        self.assertIn("rastrox-live-navigation__cue", self.shell_scss)
        self.assertIn("rastrox-live-navigation__metrics", self.shell_scss)
        self.assertIn("orientation: landscape", self.shell_scss)
        self.assertIn("orientation: portrait", self.shell_scss)
        self.assertIn("prefers-reduced-motion", self.shell_scss)
        self.assertIn("prefers-reduced-motion", self.theme_source)


    def test_live_navigation_activity_mode_has_a_primary_distance_and_average_metric(self) -> None:
        self.assertIn('navigation.mode === \'activity\'', self.shell_html)
        self.assertIn('rastrox-live-navigation__activity-summary', self.shell_html)
        self.assertIn('navigationAverageSpeedText', self.shell_html)
        self.assertIn('navigationCurrentMetricLabel', self.shell_html)
        self.assertIn('navigationAverageMetricLabel', self.shell_html)
        self.assertIn('Detener seguimiento', self.shell_html)
        self.assertIn('Pausar salida', self.shell_html)
        self.assertIn('Finalizar y guardar', self.shell_html)
        self.assertIn('formatActivitySpeed', self.shell_ts)
        self.assertIn('Ritmo promedio', self.shell_ts)
        self.assertIn('Velocidad promedio', self.shell_ts)
        self.assertIn('rastrox-live-navigation__activity-distance', self.shell_scss)
        self.assertIn('rastrox-live-navigation__activity-stats', self.shell_scss)
        self.assertIn('orientation: landscape', self.shell_scss)


    def test_saved_trace_completion_shows_a_summary_and_direct_route_link(self) -> None:
        self.assertIn("rastrox-saved-trace-summary", self.shell_html)
        self.assertIn("Abrir recorrido guardado", self.shell_html)
        for metric in (
            "savedTraceDistanceText",
            "savedTraceDurationText",
            "savedTraceMovingTimeText",
            "savedTraceAverageSpeedText",
        ):
            self.assertIn(metric, self.shell_html + self.shell_ts)
        self.assertIn("rastroxLastSaved$", self.shell_ts)
        self.assertIn("install_trace_completion_summary", self.customizer)
        self.assertIn("rastroxMovingTimeSeconds", self.customizer)
        self.assertIn("Could not stop voice guidance", self.customizer)
        self.assertIn("const stoppedAt = Date.now()", self.customizer)
        self.assertIn("Tiempo en movimiento estimado", self.shell_html)
        self.assertIn("Velocidad media estimada", self.shell_html)
        self.assertIn("rastrox-saved-trace-summary__stats", self.shell_scss)



    def test_android_activity_split_threshold_is_initialized_from_selected_activity(self) -> None:
        service = (ROOT / "upstream-customizations/trailence/android/app/src/main/java/org/trailence/routing/RastroxNavigationService.java").read_text(encoding="utf-8")
        self.assertIn("private double nextActivitySplitMeters;", service)
        self.assertIn("nextActivitySplitMeters = activityType.splitDistanceMeters;", service)
        self.assertIn("(Math.floor(activityDistanceMeters / activityType.splitDistanceMeters) + 1)", service)
        self.assertNotIn("ACTIVITY_SPLIT_METERS", service)

    def test_gps_origin_coordinates_are_narrowed_before_route_planning(self) -> None:
        for source in (self.trips_ts, self.destinations_ts):
            self.assertIn("typeof currentLatitude !== 'number'", source)
            self.assertIn("typeof currentLongitude !== 'number'", source)
            self.assertIn("Number.isFinite(currentLatitude)", source)
            self.assertIn("Number.isFinite(currentLongitude)", source)
        self.assertIn("const currentPoint = {latitude: currentLatitude, longitude: currentLongitude};", self.trips_ts)
        self.assertIn("const currentPoint = {latitude: currentLatitude, longitude: currentLongitude};", self.destinations_ts)


    def test_live_panel_separates_navigation_from_gpx_recording_controls(self) -> None:
        self.assertIn("traceRecordingActive", self.shell_ts)
        self.assertIn("traceRecordingPaused", self.shell_ts)
        self.assertIn("traceFinalizing", self.shell_ts)
        self.assertIn("recorder.pause()", self.shell_ts)
        self.assertIn("recorder.resume()", self.shell_ts)
        self.assertIn("finishLiveRecording", self.shell_ts)
        self.assertIn("recorder.stop(true)", self.shell_ts)
        self.assertIn("AlertController", self.shell_ts)
        self.assertIn("Finalizar y guardar", self.shell_html)
        self.assertIn("Detener guía", self.shell_html)
        self.assertIn("sin grabación GPX", self.shell_html)
        self.assertIn("rastrox-live-navigation__recording-note", self.shell_scss)
        self.assertIn("button.is-save", self.shell_scss)


    def test_global_recording_stop_requires_confirmation(self) -> None:
        self.assertIn("Every visible stop action must confirm", self.branding_customizer)
        self.assertIn("this.stopRecordingWithoutConfirmation()", self.branding_customizer)
        self.assertIn("this.stopRecordingWithConfirmation()", self.branding_customizer)
        self.assertIn(".setTextColor('danger')", self.branding_customizer)



    def test_main_hub_is_outdoor_first_and_keeps_all_core_destinations(self) -> None:
        self.assertIn("Tu próxima aventura", self.hub_html)
        for route in (
            "/rastrox-trips",
            "/rastrox-destinations",
            "/trails/collection/my_trails",
            "/rastrox-destinations?view=saved",
        ):
            self.assertIn(route, self.hub_html)
        for section in ("Armá tu recorrido", "Encontrá nuevos lugares", "Guardá el camino", "Tu biblioteca"):
            self.assertIn(section, self.hub_html)
        for offline_item in ("Mapa visual", "Ruteo BRouter", "GPS y voz offline"):
            self.assertIn(offline_item, self.hub_html)
        self.assertIn("BRouter calcula rutas, pero no contiene cartografía visual", self.hub_html)
        self.assertIn('aria-label="Acciones principales"', self.hub_html)
        self.assertIn("home-hero", self.hub_scss)
        self.assertIn("@media (max-width: 600px)", self.hub_scss)
        self.assertIn("@media (prefers-reduced-motion: reduce)", self.hub_scss)
        self.assertIn("IonContent, IonIcon", self.hub_ts)


if __name__ == "__main__":
    unittest.main()
