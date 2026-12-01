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


def validate() -> None:
    manifest_path = ANDROID / "app/src/main/AndroidManifest.xml"
    try:
        manifest = ET.parse(manifest_path).getroot()
    except (OSError, ET.ParseError) as exc:
        fail(f"cannot parse AndroidManifest.xml: {exc}")

    app = manifest.find("application")
    if app is None:
        fail("AndroidManifest.xml has no application element")

    if app.get(ANDROID_NS + "allowBackup") != "false":
        fail("automatic app backup must be disabled for local GPS/activity data")

    expected_permissions = {
        "android.permission.INTERNET",
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
        "android.permission.FOREGROUND_SERVICE",
        "android.permission.FOREGROUND_SERVICE_LOCATION",
        "android.permission.POST_NOTIFICATIONS",
    }
    permissions = {
        node.get(ANDROID_NS + "name")
        for node in manifest.findall("uses-permission")
    }
    missing = expected_permissions - permissions
    if missing:
        fail(f"missing required permissions: {', '.join(sorted(missing))}")

    forbidden_permissions = {
        "android.permission.ACCESS_BACKGROUND_LOCATION",
        "android.permission.REQUEST_INSTALL_PACKAGES",
    }
    present_forbidden = forbidden_permissions & permissions
    if present_forbidden:
        fail(f"unnecessary/restricted permissions remain: {', '.join(sorted(present_forbidden))}")

    service = next(
        (
            node for node in app.findall("service")
            if node.get(ANDROID_NS + "name")
            == "org.trailence.geolocation.BackgroundGeolocationService"
        ),
        None,
    )
    if service is None:
        fail("background geolocation foreground service declaration is missing")
    if service.get(ANDROID_NS + "exported") != "false":
        fail("BackgroundGeolocationService must not be exported")
    if service.get(ANDROID_NS + "foregroundServiceType") != "location":
        fail("BackgroundGeolocationService must declare foregroundServiceType=location")

    provider = next(
        (
            node for node in app.findall("provider")
            if node.get(ANDROID_NS + "name") == "androidx.core.content.FileProvider"
        ),
        None,
    )
    if provider is not None and provider.get(ANDROID_NS + "exported") != "false":
        fail("FileProvider must not be exported")

    security_path = ANDROID / "app/src/main/res/xml/network_security_config.xml"
    try:
        security = ET.parse(security_path).getroot()
    except (OSError, ET.ParseError) as exc:
        fail(f"cannot parse network_security_config.xml: {exc}")
    base = security.find("base-config")
    if base is None or base.get("cleartextTrafficPermitted") != "false":
        fail("cleartext HTTP must be disabled by the base network security config")

    main_activity = read("android/app/src/main/java/org/trailence/MainActivity.java")
    if "WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);" not in main_activity:
        fail("WebView debugging must be enabled only for debuggable builds")
    if "WebView.setWebContentsDebuggingEnabled(true);" in main_activity:
        fail("WebView debugging is hard-coded on")

    variables = read("android/variables.gradle")
    for name in ("compileSdkVersion", "targetSdkVersion"):
        match = re.search(rf"\\b{name}\\s*=\\s*(\\d+)", variables)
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
    print("  - local GPS data backup disabled")
    print("  - no background-location or package-installer permission")
    print("  - location FGS is private, typed and notification-capable")
    print("  - WebView debugging is debug-build only")
    print("  - cleartext HTTP is denied by default")
    print("  - navigation and menu touch targets >= 48px")


if __name__ == "__main__":
    try:
        validate()
    except SystemExit:
        raise
    except Exception as exc:  # Keep CI failure explicit for unexpected parser/I/O errors.
        print(f"Android launch baseline: FAIL: unexpected error: {exc}", file=sys.stderr)
        raise SystemExit(1) from exc
