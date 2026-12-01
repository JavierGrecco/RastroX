"""Android manifest policy for RastroX's explicitly authorized native trip API bridge."""

from pathlib import Path
import re


_REMOVE_INTERNET_PERMISSION = re.compile(
    r'\s*<uses-permission\b'
    r'(?=[^>]*\bandroid:name\s*=\s*["\']android\.permission\.INTERNET["\'])'
    r'(?=[^>]*\btools:node\s*=\s*["\']remove["\'])'
    r'[^>]*/>\s*',
    flags=re.IGNORECASE,
)
_ACTIVE_INTERNET_PERMISSION = re.compile(
    r'<uses-permission\b'
    r'(?=[^>]*\bandroid:name\s*=\s*["\']android\.permission\.INTERNET["\'])'
    r'(?![^>]*\btools:node\s*=\s*["\']remove["\'])'
    r'[^>]*/>',
    flags=re.IGNORECASE,
)
_PERMISSION_LINE = '    <uses-permission android:name="android.permission.INTERNET" />'


def ensure_optional_native_networking(manifest_text: str) -> str:
    """Allow INTERNET for the bounded native bridge, never via an overlay removal rule."""
    if not isinstance(manifest_text, str) or "<manifest" not in manifest_text:
        raise ValueError("AndroidManifest.xml no parece ser un manifiesto válido.")

    content = _REMOVE_INTERNET_PERMISSION.sub("\\n", manifest_text)
    if _ACTIVE_INTERNET_PERMISSION.search(content):
        return content

    permission_anchor = "<!-- Permissions -->"
    if permission_anchor in content:
        return content.replace(
            permission_anchor,
            permission_anchor + "\\n" + _PERMISSION_LINE,
            1,
        )

    application = re.search(r"(?m)^[ \\t]*<application\\b", content)
    if not application:
        raise ValueError("No se encontró dónde declarar INTERNET en AndroidManifest.xml.")
    return content[:application.start()] + _PERMISSION_LINE + "\\n" + content[application.start():]


def update_android_manifest(path: Path) -> bool:
    """Apply the policy to one source or flavor manifest; return whether it changed."""
    original = path.read_text(encoding="utf-8")
    updated = ensure_optional_native_networking(original)
    if updated == original:
        return False
    path.write_text(updated, encoding="utf-8")
    return True
