#!/usr/bin/env python3
"""Apply small, deterministic RastroX adaptations to the pinned Trailence source."""

from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
UPSTREAM = ROOT / "upstream" / "trailence-front"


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


if __name__ == "__main__":
    main()
