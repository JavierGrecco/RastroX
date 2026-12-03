#!/usr/bin/env python3
"""Validate RastroX's effective Android manifest and UX launch safeguards."""

from __future__ import annotations

import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = ROOT / "upstream" / "trailence-front"
ANDROID = UPSTREAM / "android"
ANDROID_NS = "{http://schemas.android.com/apk/res/android}"


def fail(message: str) -> None:
    raise SystemExit(f"Android launch baseline: FAIL: {message}")


def read(relative: str) -> str:
    path = UPSTREAM / relative
    if not path.is_file():
        fail(f"missing required file: {relative}")
    return path.read_text(encoding="utf-8")


def validate_manifest(relative_path: str) -> None:
    manifest_path = UPSTREAM / relative_path
    try:
        manifest = ET.parse(manifest_path).getroot()
    except (OSError, ET.ParseError) as exc:
        fail(f"cannot parse {relative_path}: {exc}")

    app = manifest.find("application")
    if app is None:
        fail(f"{relative_path} has no application element")
    if app.get(ANDROID_NS + "allowBackup") != "false":
        fail(f"{relative_path}: automatic app backup must be disabled")

    expected_permissions = {
        "android.permission.INTERNET",
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
        "android.permission.FOREGROUND_SERVICE",
        "android.permission.FOREGROUND_SERVICE_LOCATION",
        "android.permission.POST_NOTIFICATIONS",
    }
    permission_nodes = manifest.findall("uses-permission")
    permissions = {node.get(ANDROID_NS + "name"): node for node in permission_nodes}
    missing = expected_permissions - permissions.keys()
    if missing:
        fail(f"{relative_path}: missing permissions {', '.join(sorted(missing))}")

    forbidden_permissions = {
        "android.permission.ACCESS_BACKGROUND_LOCATION",
        "android.permission.REQUEST_INSTALL_PACKAGES",
    }
    present_forbidden = forbidden_permissions & permissions.keys()
    if present_forbidden:
        fail(f"{relative_path}: forbidden/unnecessary permissions {', '.join(sorted(present_forbidden))}")

    for legacy_permission in (
        "android.permission.READ_EXTERNAL_STORAGE",
        "android.permission.WRITE_EXTERNAL_STORAGE",
    ):
        node = permissions.get(legacy_permission)
        if node is not None:
            max_sdk = node.get(ANDROID_NS + "maxSdkVersion")
            if max_sdk is None or int(max_sdk) > 28:
                fail(f"{relative_path}: {legacy_permission} must be limited to API 28 (camera gallery compatibility only)")

    expected_services = (
        "org.trailence.geolocation.BackgroundGeolocationService",
        "org.trailence.routing.RastroxNavigationService",
    )
    for service_name in expected_services:
        service = next(
            (node for node in app.findall("service")
             if node.get(ANDROID_NS + "name") == service_name),
            None,
        )
        if service is None:
            fail(f"{relative_path}: missing foreground location service {service_name}")
        if service.get(ANDROID_NS + "exported") != "false":
            fail(f"{relative_path}: {service_name} must not be exported")
        if service.get(ANDROID_NS + "foregroundServiceType") != "location":
            fail(f"{relative_path}: {service_name} must declare foregroundServiceType=location")

    provider = next(
        (node for node in app.findall("provider")
         if node.get(ANDROID_NS + "name") == "androidx.core.content.FileProvider"),
        None,
    )
    if provider is not None and provider.get(ANDROID_NS + "exported") != "false":
        fail(f"{relative_path}: FileProvider must not be exported")

    receiver = next(
        (node for node in app.findall("receiver")
         if node.get(ANDROID_NS + "name") == "org.trailence.InstallReceiver"),
        None,
    )
    if receiver is not None and receiver.get(ANDROID_NS + "exported") != "false":
        fail(f"{relative_path}: InstallReceiver must not be exported")

    security_path = manifest_path.parent / "res" / "xml" / "network_security_config.xml"
    try:
        security = ET.parse(security_path).getroot()
    except (OSError, ET.ParseError) as exc:
        fail(f"cannot parse {security_path.relative_to(UPSTREAM)}: {exc}")
    base = security.find("base-config")
    if base is None or base.get("cleartextTrafficPermitted") != "false":
        fail(f"{relative_path}: cleartext HTTP must be disabled by base network config")


def validate() -> None:
    manifests = [
        "android/app/src/main/AndroidManifest.xml",
        "android/environments/fdroid/app/src/main/AndroidManifest.xml",
        "android/environments/playstore/app/src/main/AndroidManifest.xml",
        "android/environments/appgallery/app/src/main/AndroidManifest.xml",
    ]
    for manifest in manifests:
        validate_manifest(manifest)

    for flavor in ("fdroid", "playstore", "appgallery"):
        gradle_path = f"android/environments/{flavor}/app.gradle"
        if not (UPSTREAM / gradle_path).is_file():
            fail(f"missing distribution flavor config: {gradle_path}")
        if "appId = 'org.rastrox.app'" not in read(gradle_path):
            fail(f"{flavor} flavor must use package id org.rastrox.app")

        strings_path = f"android/environments/{flavor}/app/src/main/res/values/strings.xml"
        try:
            strings_root = ET.parse(UPSTREAM / strings_path).getroot()
        except (OSError, ET.ParseError) as exc:
            fail(f"cannot parse {strings_path}: {exc}")
        values = {node.get("name"): node.text for node in strings_root.findall("string")}
        if values.get("app_name") != "RastroX" or values.get("title_activity_main") != "RastroX":
            fail(f"{flavor} launcher label must be RastroX")
        if values.get("package_name") != "org.rastrox.app":
            fail(f"{flavor} package_name resource must match org.rastrox.app")

    preferences_ts = read("src/app/pages/preferences/preferences.page.ts")
    for marker in (
        "import { RastroXTtsService, RastroXTtsVoice }",
        "  ttsVoices: RastroXTtsVoice[] = [];",
        "  ttsSelectedVoice = 'daniela-ar';",
        "  ttsAcceptLaura = false;",
    ):
        if preferences_ts.count(marker) != 1:
            fail(f"Preferences TTS customization must appear exactly once: {marker}")
    global_styles = read("src/global.scss")
    if global_styles.count('@use "style/rastrox-theme.scss";') != 1:
        fail("RastroX theme stylesheet must be imported exactly once")

    main_activity = read("android/app/src/main/java/org/trailence/MainActivity.java")
    if "WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0);" not in main_activity:
        fail("WebView debugging must be enabled only when the installed package is debuggable")
    if "WebView.setWebContentsDebuggingEnabled(true);" in main_activity:
        fail("WebView debugging is hard-coded on")

    trailence_plugin = read("android/app/src/main/java/org/trailence/TrailencePlugin.java")
    keep_on_screen_method = trailence_plugin.split("public void setKeepOnScreenLock(PluginCall call)", 1)[1].split(
        "public void getKeepOnScreenLock", 1
    )[0]
    if "WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON" not in keep_on_screen_method:
        fail("navigation screen lock must use FLAG_KEEP_SCREEN_ON")
    if "setShowWhenLocked" in keep_on_screen_method or "FLAG_SHOW_WHEN_LOCKED" in keep_on_screen_method:
        fail("navigation screen lock must prevent display sleep, not merely show over the lock screen")

    navigation_service = read("src/app/services/rastrox/rastrox-navigation.service.ts")
    for marker in (
        "ScreenLockService",
        "this.setScreenAwake(next.active && !next.paused)",
        "private async setScreenAwake(enabled: boolean)",
    ):
        if marker not in navigation_service:
            fail(f"active navigation must manage the Android screen-awake flag: {marker}")

    map_component = read("src/app/components/map/map.component.ts")
    if "navigationBecameActive && this.visible && !this.isFullScreen" not in map_component:
        fail("visible map must enter fullscreen automatically during active GPS navigation")
    if "else if (navigationBecameInactive && this.isFullScreen) this.exitFullScreen()" not in map_component:
        fail("map fullscreen must be released when navigation ends")
    if "if (!visible) rastroxNavigationWasActive = false;" not in map_component:
        fail("re-entering the map during active navigation must restore the fullscreen latch")
    map_template = read("src/app/components/map/map.component.html")
    if map_template.count('[itemMinWidth]="64"') != 2 or map_template.count('[itemMaxWidth]="64"') != 2:
        fail("map toolbars must have readable minimum widths on phones")

    if "phoneLockTool.visible = phoneLockTool.available && !this.injector.get(RastroxNavigationService).active;" not in map_component:
        fail("manual screen-lock toggle must be hidden while native navigation owns the awake flag")

    navigation_plugin = read("android/app/src/main/java/org/trailence/routing/RastroxNavigationPlugin.java")
    if "public void replaceNavigationRoute(PluginCall call)" not in navigation_plugin:
        fail("native navigation must support validated replacement route geometry")
    if "RastroxNavigationService.ACTION_REPLACE_ROUTE" not in navigation_plugin:
        fail("native route replacement must be dispatched to the foreground GPS service")
    navigation_runtime = read("android/app/src/main/java/org/trailence/routing/RastroxNavigationService.java")
    for marker in (
        "ACTION_REPLACE_ROUTE",
        "private void replaceActiveRoute(Intent intent)",
        "KEY_CURRENT_FIX_TIME",
        "currentLatitude",
        "currentLongitude",
    ):
        if marker not in navigation_runtime:
            fail(f"native navigation must publish fresh GPS fixes and apply replacement routes: {marker}")

    reroute_service = read("src/app/services/rastrox/rastrox-navigation.service.ts")
    for marker in (
        "public async enableStreetReroute",
        "this.tripPlanning.isEligibleForStreetReroute",
        "this.tripPlanning.calculateStreetReroute",
        "public async recalculateStreetRouteNow()",
        "fixAge > 45000",
        "accuracy! > 15",
        "maxStreetRerouteAttempts = 2",
    ):
        if marker not in reroute_service:
            fail(f"street-only rerouting safety check missing: {marker}")
    reroute_policy = read("src/app/services/rastrox/rastrox-road-reroute.utils.ts")
    for marker in ("isStreetOnlyReroute", "hasPublicRerouteAccess", "new Set([1, 2, 3])"):
        if marker not in reroute_policy:
            fail(f"street-only waytype policy missing: {marker}")

    for marker in ("isNearestPublicStreet", "distanceToOsmWayMeters", "nearest.eligible && nearest.distance <= maximumDistanceMeters"):
        if marker not in reroute_policy:
            fail(f"nearest public street geometry guard missing: {marker}")
    reroute_tests = read("src/app/services/rastrox/rastrox-road-reroute.utils.spec.ts")
    for marker in ("nearest mapped highway", "parallelPath", "private road"):
        if marker not in reroute_tests:
            fail(f"nearest road versus off-road regression test missing: {marker}")
    reroute_tests = read("src/app/services/rastrox/rastrox-road-reroute.utils.spec.ts")
    for marker in ("rejects path, track, footway", "fails closed", "private, closed"):
        if marker not in reroute_tests:
            fail(f"street-only rerouting regression test missing: {marker}")
    for marker in ("mapOpenRouteServiceTurnType", "mapOpenRouteServiceTurnType(8)).toBeUndefined()", "mapOpenRouteServiceTurnType(7)).toBe('RNDB')"):
        if marker not in reroute_tests:
            fail(f"OpenRouteService turn cue regression test missing: {marker}")
    reroute_tool = read("src/app/components/map/tools/rastrox-navigation-tool.ts")
    if "Se enviarán tu posición y el destino" not in reroute_tool:
        fail("live street rerouting must require explicit location-sharing disclosure")

    privacy_page = read("src/app/pages/privacy-policy/privacy-policy.page.ts")
    for lang in ("es", "en", "de", "fr", "it", "pt"):
        privacy = read(f"src/assets/privacy-policy.3.{lang}.html")
        if "RASTROX_PILOT_PRIVACY_NOTICE" not in privacy:
            fail(f"{lang} RastroX pilot privacy notice was not generated")
        if "Trailence" in privacy:
            fail(f"{lang} privacy page still contains legacy Trailence data disclosures")
    if "catchError" not in privacy_page or "privacy-policy.3.en.html" not in privacy_page:
        fail("privacy page must fall back to English instead of rendering blank")

    preferences_ts = read("src/app/pages/preferences/preferences.page.ts")
    if preferences_ts.count("import { RastroXTtsService, RastroXTtsVoice }") != 1:
        fail("preferences page must contain exactly one RastroX TTS service import")
    for member, declaration in (
        ("ttsVoices", r"^  ttsVoices\s*:"),
        ("ttsSelectedVoice", r"^  ttsSelectedVoice\s*="),
        ("ttsSpeed", r"^  ttsSpeed\s*="),
        ("ttsBusy", r"^  ttsBusy\s*="),
        ("ttsPlayingVoice", r"^  ttsPlayingVoice\s*="),
        ("ttsAcceptLaura", r"^  ttsAcceptLaura\s*="),
    ):
        if len(re.findall(declaration, preferences_ts, flags=re.MULTILINE)) != 1:
            fail(f"preferences page must contain exactly one {member} class-field declaration")
    global_scss = read("src/global.scss")
    if global_scss.count('@use "style/rastrox-theme.scss";') != 1:
        fail("RastroX theme stylesheet must be imported exactly once")

    variables = read("android/variables.gradle")
    for name in ("compileSdkVersion", "targetSdkVersion"):
        match = re.search(rf"\b{name}\s*=\s*(\d+)", variables)
        if match is None or int(match.group(1)) < 36:
            fail(f"{name} must be at least 36 for current Android/Play requirements")

    menu_scss = read("src/app/components/menus/global-menu/menu.component.scss")
    if menu_scss.count("min-height: 48px;") < 2:
        fail("global menu interactive rows must have at least 48px touch targets")
    shell_scss = read("src/app/app.component.scss")
    if "min-height: 48px;" not in shell_scss:
        fail("live GPS navigation controls must have at least 48px touch targets")

    print("Android launch baseline: PASS")
    print("  - target/compile SDK >= 36")
    print("  - all distribution flavors verified (debug, F-Droid, Play, AppGallery)")
    print("  - flavor applicationId and launcher label are RastroX")
    print("  - local GPS data backup disabled")
    print("  - no background-location or package-installer permission")
    print("  - legacy shared-storage permissions limited to API 28")
    print("  - both location foreground services are private and typed")
    print("  - WebView debugging is enabled only for debuggable packages")
    print("  - cleartext HTTP is denied by default")
    print("  - navigation and menu touch targets >= 48px")
    print("  - RastroX pilot privacy notice available in Spanish, English and explicit English fallback for other locales")


if __name__ == "__main__":
    try:
        validate()
    except SystemExit:
        raise
    except Exception as exc:  # Keep CI failure explicit for unexpected parser/I/O errors.
        print(f"Android launch baseline: FAIL: unexpected error: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
