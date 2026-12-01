#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
UPSTREAM_DIR="$ROOT_DIR/upstream/trailence-front"
PATCH_DIR="$ROOT_DIR/patches/trailence"
PINNED_COMMIT="ca67c521de2914621f392951598c6a471ecf99e3"

usage() {
  cat <<'EOF'
Uso:
  ./scripts/rastrox.sh bootstrap    Inicializa el upstream completo y aplica parches RastroX.
  ./scripts/rastrox.sh install      Instala dependencias Node y prepara recursos.
  ./scripts/rastrox.sh test         Ejecuta las pruebas web del upstream.
  ./scripts/rastrox.sh build-debug  Compila el APK debug de RastroX.
  ./scripts/rastrox.sh status       Muestra versión y estado del proyecto.
EOF
}

init_upstream() {
  git -C "$ROOT_DIR" submodule sync --recursive
  git -C "$ROOT_DIR" submodule update --init --recursive

  if [[ ! -f "$UPSTREAM_DIR/package.json" ]]; then
    echo "No se pudo inicializar upstream/trailence-front." >&2
    exit 1
  fi

  actual="$(git -C "$UPSTREAM_DIR" rev-parse HEAD)"
  if [[ "$actual" != "$PINNED_COMMIT" ]]; then
    echo "Versión upstream inesperada: $actual (esperada: $PINNED_COMMIT)." >&2
    echo "Revisar y actualizar el pin antes de compilar." >&2
    exit 1
  fi
}

apply_patches() {
  for patch_file in "$PATCH_DIR"/*.patch; do
    [[ -f "$patch_file" ]] || continue
    if git -C "$UPSTREAM_DIR" apply --check "$patch_file" >/dev/null 2>&1; then
      git -C "$UPSTREAM_DIR" apply "$patch_file"
      echo "Aplicado: $(basename "$patch_file")"
    elif git -C "$UPSTREAM_DIR" apply --reverse --check "$patch_file" >/dev/null 2>&1; then
      echo "Ya aplicado: $(basename "$patch_file")"
    else
      echo "Diagnóstico de aplicación de parche:" >&2
      git -C "$UPSTREAM_DIR" apply --check --verbose "$patch_file" || true
      echo "El parche no coincide con el upstream fijado: $patch_file" >&2
      echo "No se modificó automáticamente el código. Revisar conflictos." >&2
      exit 1
    fi
  done
  python3 "$ROOT_DIR/scripts/apply_upstream_customizations.py"
}

install_dependencies() {
  cd "$UPSTREAM_DIR"
  if [[ ! -d node_modules || ! -d node_modules/fit-file-parser ]]; then
    npm ci --no-audit --ignore-scripts
  fi
  npm run postinstall
}

build_debug() {
  init_upstream
  apply_patches
  install_dependencies

  cd "$UPSTREAM_DIR"
  npx ionic capacitor sync android --configuration=android-fdroid

  # Copiar el flavor F-Droid, personalizado con la identidad RastroX.
  cp -R android/environments/fdroid/* android/

  # El build Gradle upstream importa keys.gradle incluso para debug.
  # Un archivo local vacío basta para assembleDebug y está ignorado por Git.
  if [[ ! -f android/keys.gradle ]]; then
    printf 'ext { jkspass = "" }\n' > android/keys.gradle
  fi

  # Native sherpa-onnx runtime is downloaded from the signed upstream release
  # and verified by SHA-256; model weights remain separate on-demand downloads.
  python3 "$ROOT_DIR/scripts/download_sherpa_android_runtime.py" "$UPSTREAM_DIR/android/app/src/main/jniLibs"

  cd android
  chmod +x gradlew
  ./gradlew --no-daemon testDebugUnitTest assembleDebug

  echo
  echo "APK generado:"
  echo "$UPSTREAM_DIR/android/app/build/outputs/apk/debug/app-debug.apk"
}

COMMAND="${1:-help}"
if [[ -z "$COMMAND" ]]; then COMMAND="help"; fi

case "$COMMAND" in
  bootstrap)
    init_upstream
    apply_patches
    ;;
  install)
    init_upstream
    apply_patches
    install_dependencies
    ;;
  test)
    init_upstream
    apply_patches
    install_dependencies
    cd "$UPSTREAM_DIR"
    npm run test-ci -- --browsers=ChromeHeadless
    ;;
  build-debug)
    build_debug
    ;;
  status)
    init_upstream
    echo "Commit upstream: $(git -C "$UPSTREAM_DIR" rev-parse HEAD)"
    echo "Directorio: $UPSTREAM_DIR"
    git -C "$UPSTREAM_DIR" status --short
    ;;
  help|-h|--help)
    usage
    ;;
  *)
    usage >&2
    exit 2
    ;;
esac
