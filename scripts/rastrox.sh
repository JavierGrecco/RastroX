#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
UPSTREAM_DIR="$ROOT_DIR/upstream/trailence-front"
FIT_PARSER_DIR="$ROOT_DIR/upstream/fit-parser"
BROUTER_DIR="$ROOT_DIR/upstream/brouter"
PATCH_DIR="$ROOT_DIR/patches/trailence"
PINNED_COMMIT="ca67c521de2914621f392951598c6a471ecf99e3"
PINNED_FIT_PARSER_COMMIT="5c3f60d87b24ef2978daa888c8632b9f6ff5f9b8"
PINNED_BROUTER_COMMIT="4d2639af77ea5ed9c30d3e400764eb6f9e8522da"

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

  if [[ ! -f "$FIT_PARSER_DIR/src/fit-parser.ts" ]]; then
    echo "No se pudo inicializar upstream/fit-parser." >&2
    exit 1
  fi
  actual_fit_parser="$(git -C "$FIT_PARSER_DIR" rev-parse HEAD)"
  if [[ "$actual_fit_parser" != "$PINNED_FIT_PARSER_COMMIT" ]]; then
    echo "Versión FIT parser inesperada: $actual_fit_parser (esperada: $PINNED_FIT_PARSER_COMMIT)." >&2
    echo "Revisar y actualizar el pin antes de compilar." >&2
    exit 1
  fi

  if [[ ! -f "$BROUTER_DIR/settings.gradle" || ! -f "$BROUTER_DIR/LICENSE" ]]; then
    echo "No se pudo inicializar el repositorio completo upstream/brouter." >&2
    exit 1
  fi
  actual_brouter="$(git -C "$BROUTER_DIR" rev-parse HEAD)"
  if [[ "$actual_brouter" != "$PINNED_BROUTER_COMMIT" ]]; then
    echo "Versión BRouter inesperada: $actual_brouter (esperada: $PINNED_BROUTER_COMMIT)." >&2
    echo "Revisar y actualizar el pin antes de compilar." >&2
    exit 1
  fi
  for module in brouter-core brouter-mapaccess brouter-util brouter-expressions brouter-codec brouter-map-creator; do
    if [[ ! -d "$BROUTER_DIR/$module/src/main/java" ]]; then
      echo "Falta el módulo BRouter requerido: $module." >&2
      exit 1
    fi
  done
}

apply_patches() {
  # The customizer creates this RastroX-only service after the branding patch
  # has been applied. It remains as a stable marker for subsequent commands in
  # the same checkout, because later customizations legitimately change lines
  # that the original patch would otherwise use for reverse-checking.
  local customization_marker="$UPSTREAM_DIR/src/app/services/rastrox/saved-destinations.service.ts"
  if [[ -f "$customization_marker" ]]; then
    echo "Parches RastroX ya aplicados; se omite la reaplicación."
  else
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
  fi
  python3 "$ROOT_DIR/scripts/apply_upstream_customizations.py"
  python3 "$ROOT_DIR/scripts/apply_tts_customizations.py"
  python3 "$ROOT_DIR/scripts/validate_android_launch_baseline.py"
}

install_dependencies() {
  cd "$UPSTREAM_DIR"
  if [[ ! -d node_modules ]]; then
    npm ci --no-audit --ignore-scripts
  fi
  npm run postinstall
}

prepare_brouter_android_runtime() {
  local android_dir="$UPSTREAM_DIR/android"
  local app_libs="$android_dir/app/libs"
  local profile_assets="$android_dir/app/src/main/assets/rastrox/brouter/profiles2"
  local module
  local jar

  cd "$BROUTER_DIR"
  chmod +x gradlew
  ./gradlew --no-daemon :brouter-core:jar :brouter-mapaccess:jar :brouter-util:jar :brouter-expressions:jar :brouter-codec:jar

  mkdir -p "$app_libs"
  rm -f "$app_libs"/rastrox-brouter-*.jar
  for module in brouter-core brouter-mapaccess brouter-util brouter-expressions brouter-codec; do
    local -a jars=()
    mapfile -t jars < <(find "$BROUTER_DIR/$module/build/libs" -maxdepth 1 -type f -name '*.jar' ! -name '*-sources.jar' ! -name '*-javadoc.jar' | sort)
    if [[ "${#jars[@]}" -ne 1 ]]; then
      echo "Se esperaba un único JAR compilado para $module; encontrados: ${#jars[@]}." >&2
      exit 1
    fi
    jar="${jars[0]}"
    cp "$jar" "$app_libs/rastrox-$module.jar"
  done

  mkdir -p "$profile_assets"
  rm -f "$profile_assets"/*.brf "$profile_assets"/lookups.dat "$profile_assets"/version.txt
  cp "$BROUTER_DIR"/misc/profiles2/*.brf "$profile_assets/"
  cp "$BROUTER_DIR/misc/profiles2/lookups.dat" "$profile_assets/lookups.dat"
  printf '%s\n' "$PINNED_BROUTER_COMMIT" > "$profile_assets/version.txt"

  for module in brouter-core brouter-mapaccess brouter-util brouter-expressions brouter-codec; do
    if [[ ! -s "$app_libs/rastrox-$module.jar" ]]; then
      echo "No se pudo empaquetar el módulo runtime $module." >&2
      exit 1
    fi
  done
  for module in trekking fastbike gravel mtb; do
    if [[ ! -s "$profile_assets/$module.brf" ]]; then
      echo "Falta el perfil BRouter requerido: $module.brf." >&2
      exit 1
    fi
  done
  if [[ ! -s "$profile_assets/lookups.dat" ]]; then
    echo "Falta lookups.dat para resolver etiquetas OSM en los perfiles BRouter." >&2
    exit 1
  fi
  echo "BRouter runtime preparado: 5 módulos Java, perfiles y lookups incluidos en Android."
  cd "$UPSTREAM_DIR"
}

build_debug() {
  init_upstream
  apply_patches
  install_dependencies

  cd "$UPSTREAM_DIR"
  npx ionic capacitor sync android --configuration=android-fdroid

  # Copiar el flavor F-Droid, personalizado con la identidad RastroX.
  cp -R android/environments/fdroid/* android/
  # Re-check after the flavor overlay: it can replace the base manifest/resources.
  python3 "$ROOT_DIR/scripts/validate_android_launch_baseline.py"

  # Compile only BRouter's Java runtime modules and package them into Trailence's existing app/libs.
  # The independent BRouter Android application and its Gradle build are not included in this APK.
  prepare_brouter_android_runtime

  # Download the pinned sherpa-onnx Android JNI runtime; voice models remain
  # user-selected, verified on-demand downloads in app-private storage.
  python3 "$ROOT_DIR/scripts/download_sherpa_android_runtime.py" "$UPSTREAM_DIR/android/app/src/main/jniLibs"

  # El build Gradle upstream importa keys.gradle incluso para debug.
  # Un archivo local vacío basta para assembleDebug y está ignorado por Git.
  if [[ ! -f android/keys.gradle ]]; then
    printf 'ext { jkspass = "" }\n' > android/keys.gradle
  fi

  cd android
  chmod +x gradlew
  ./gradlew --no-daemon testDebugUnitTest assembleDebug

  # Verify the packaged APK, not just the source manifests, has no network permission.
  local apk_path="$UPSTREAM_DIR/android/app/build/outputs/apk/debug/app-debug.apk"
  local aapt="$ANDROID_HOME/build-tools/36.0.0/aapt"
  if [[ ! -x "$aapt" ]]; then
    echo "No se encontró aapt en Android build-tools 36.0.0." >&2
    exit 1
  fi
  local apk_permissions
  apk_permissions="$("$aapt" dump permissions "$apk_path")"
  if ! grep -Fq "android.permission.INTERNET" <<< "$apk_permissions"; then
    echo "El APK no declara android.permission.INTERNET; el planificador online nativo no podria funcionar." >&2
    exit 1
  fi
  for forbidden in "android.permission.ACCESS_BACKGROUND_LOCATION" "android.permission.REQUEST_INSTALL_PACKAGES"; do
    if grep -Fq "$forbidden" <<< "$apk_permissions"; then
      echo "El APK contiene un permiso no aprobado para el piloto: $forbidden" >&2
      exit 1
    fi
  done

  local apk_badging
  apk_badging="$("$aapt" dump badging "$apk_path")"
  if ! grep -Fq "targetSdkVersion:'36'" <<< "$apk_badging"; then
    echo "El APK no declara target SDK 36." >&2
    exit 1
  fi
  if ! grep -Fq "package: name='org.rastrox.app'" <<< "$apk_badging"; then
    echo "El identificador de paquete del APK no es org.rastrox.app." >&2
    exit 1
  fi
  if ! grep -Fq "application-label:'RastroX'" <<< "$apk_badging"; then
    echo "El nombre visible del APK no es RastroX." >&2
    exit 1
  fi
  echo "Verificado: targetSdk 36, paquete RastroX, INTERNET opt-in, sin ubicación always ni permiso de instalar paquetes."

  echo
  echo "APK generado:"
  echo "$apk_path"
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

    # Run the complete vendored FIT parser project's own profile/type/unit checks.
    cd "$FIT_PARSER_DIR"
    if [[ ! -d node_modules ]]; then
      npm ci --no-audit --ignore-scripts
    fi
    npm run codegen:check
    npm run type-check
    npm test -- --run

    # Validate local BRouter segment pack generation and manifest/checksum rules.
    python3 -m unittest discover -s "$ROOT_DIR/scripts/tests" -p 'test_*.py'

    # Run the complete BRouter engine project's Java unit tests with its own pinned Gradle wrapper.
    cd "$BROUTER_DIR"
    chmod +x gradlew
    ./gradlew --no-daemon test

    # Run Trailence/RastroX web application tests, including FIT import integration.
    cd "$UPSTREAM_DIR"
    npm run test-ci -- --browsers=ChromeHeadless
    ;;
  build-debug)
    build_debug
    ;;
  status)
    init_upstream
    echo "Commit upstream: $(git -C "$UPSTREAM_DIR" rev-parse HEAD)"
    echo "Commit FIT parser: $(git -C "$FIT_PARSER_DIR" rev-parse HEAD)"
    echo "Commit BRouter: $(git -C "$BROUTER_DIR" rev-parse HEAD)"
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
