# Voz y síntesis de voz offline en RastroX

**Estado:** implementación incremental en la rama `feat/tts-offline-latino` (2026-12-01).  
**PR:** [#12 — TTS latino offline](https://github.com/JavierGrecco/RastroX/pull/12).

## 1. Auditoría del proyecto

RastroX integra Trailence v2.3.3 como submódulo y mantiene sus cambios propios en `upstream-customizations/trailence/` y mediante `scripts/apply_upstream_customizations.py`. En la base previa no había un motor TTS propio ni un catálogo regional de voces.

Configurar `es-419` en una preferencia no garantiza que Android tenga una voz latinoamericana instalada. Tampoco permite distinguir por sí solo si el motor concreto necesita conexión de red. Por eso la nueva función usa voces descargadas y almacenadas por RastroX, sin recurrir a una voz del sistema de región desconocida.

## 2. Arquitectura implementada en la rama

- **Motor local:** sherpa-onnx v1.13.8, con API Android/Java VITS adaptada a las clases necesarias para RastroX. El código del motor se distribuye bajo Apache-2.0; su texto se incluye en `LICENSES/SHERPA-ONNX-APACHE-2.0.txt`.
- **Bibliotecas nativas:** el build descarga el archivo Android oficial de sherpa-onnx v1.13.8, comprueba su SHA-256 y copia `libonnxruntime.so` y `libsherpa-onnx-jni.so` a los directorios ABI antes de compilar el APK. Las librerías nativas no se guardan en el repositorio.
- **Modelos:** se descargan bajo demanda al almacenamiento privado de la app. Se verifica el hash, se extrae en un directorio temporal, se comprueba que el paquete tenga los archivos esperados y recién entonces se instala.
- **Puente nativo:** `RastroXTtsPlugin` expone catálogo, descarga, eliminación, selección, síntesis de prueba y detención.
- **Servicio Angular común:** `src/app/services/rastrox/rastrox-tts.service.ts` envuelve el plugin nativo. Preferencias lo usa para previsualizar voces y cualquier pantalla puede consumir la misma API.
- **Control de reproducción:** la muestra puede detenerse desde Ajustes; la cancelación libera el reproductor y evita errores de finalización falsos.
- **Interfaz:** la sección de voz se añade a Ajustes → Voz de navegación. El usuario descarga, escucha una frase de muestra, selecciona su voz, ajusta velocidad y puede eliminar las demás.
- **Persistencia:** el ID elegido se guarda en preferencias privadas de Android; la velocidad queda guardada localmente en el dispositivo.
- **Idiomas de interfaz:** la sección se agrega a los recursos de traducción en inglés, español, alemán, francés, italiano y portugués.

Los modelos neuronales no se incorporan al APK base. Así la instalación inicial no descarga decenas de megabytes de voces que quizá no se usen.

## 3. Catálogo de voces y límites reales

| Voz | Región / fonemizador | Perfil | Calidad / tamaño | Licencia | Estado en esta rama |
|---|---|---|---|---|---|
| Daniela | Argentina (`es_AR`, espeak `es-419`) | Femenina | Alta · 35 MB | MIT | Voz oficial Piper; paquete int8 y hash SHA-256 fijado |
| Laura | México (`es-419`) | Femenina | Alta · tamaño del ONNX indicado al descargar | CC BY-NC 4.0 | Descarga opcional, requiere aceptar uso no comercial; se convierte a formato sherpa localmente |
| Ald | México (`es_MX`, espeak `es-419`) | Masculina | Media · 21 MB | MIT | Voz oficial Piper; paquete int8 y hash SHA-256 fijado |
| Alejo | Colombia (`es-CO`, fonemas `es-419`) | Masculina | x_high experimental · 114 MB | CC BY-SA 4.0 | Descarga opcional desde un revision fijado; verificación SHA-256 y conversión local a sherpa |
| Claude | México (`es_MX`, fonemas `es-419`) | Sin clasificación de género | Alta · 21 MB | MIT | Alternativa adicional; perfil no verificado, no se cuenta dentro de las dos voces masculinas |

Hashes fijados para los paquetes oficiales de sherpa-onnx:
- Daniela: `7218f0a119e4c16533ac187f71ab3019f2092f1594e43fef8392ae1f5b64abab`
- Ald: `447e82d080719409db08e54a4b6eec2e4b6ba850b98dcaf09d3fc67bf30ff692`
- Claude: `0f9fc9c07d2e17bdc0f5f33a657addae92085da85704cb86a861e59d32f3bbfa`

Se investigó además [Farid Dieck — Spanish (MX)](https://piperhub.org/es/model/farid-dieck-spanish-mx-medium/): la ficha lo marca masculino y `es-419`, pero declara licencia **no indicada**. No se habilita en RastroX hasta obtener permiso verificable del titular.

El modelo Laura proviene de [HirCoir/Piper-TTS-Laura](https://huggingface.co/HirCoir/Piper-TTS-Laura), está marcado con licencia CC BY-NC 4.0 y declara `es-419` en su configuración. **Alejo** proviene de [igortamara/slr-co-male-training-piper](https://huggingface.co/datasets/igortamara/slr-co-male-training-piper), model card fijada a `bf81351f9c32b00fbbfdf1fd55f8c39f77f462b9`, que lo identifica como voz masculina colombiana sobre el corpus OpenSLR 72 y publica CC BY-SA 4.0. Su descarga se fija a una revisión inmutable y el archivo ONNX se verifica con SHA-256 `c1415da8e5409734e9be7623d34914461674eb1efc83873d5e6332cb61ed1068` (véase nota de validación más abajo). Laura no debe usarse con fines comerciales. La app exige aceptación explícita antes de descargarla y atribuye el modelo a HirCoir.

La combinación de catálogo queda ahora en cuatro perfiles con género declarado por sus fichas/model cards: **Daniela y Laura (femeninas), Ald y Alejo (masculinas)**. Laura conserva su restricción no comercial; Alejo es grande y experimental (114 MB, CC BY-SA 4.0). Claude permanece como quinta alternativa de género no clasificado y no se contabiliza entre las cuatro opciones principales. La clasificación de género procede del catálogo/model card; la calidad de voz, la pronunciación local y el rendimiento real todavía requieren escucha y prueba en dispositivos.

## 4. Reglas de idioma y fallback

La nueva ruta de síntesis usa las voces regionales RastroX descargadas. No busca una voz española genérica del dispositivo ni cambia automáticamente a `es-ES`. Tampoco utiliza un fallback silencioso al motor de Android. Si el modelo no está instalado o falla la carga, la operación devuelve un error y la UI informa que hace falta descargar o elegir otra voz.

La auditoría del sistema Android (enumerar voces del dispositivo, locale real y requisito de red) queda separada de esta primera integración; no se debe presentar como implementada todavía.

## 5. Estado funcional actual

Implementado en código:
- catálogo de cuatro perfiles con metadatos de región, licencia, calidad y estado de validación;
- descargas de paquetes oficiales con límite de tamaño y verificación SHA-256;
- extracción segura y almacenamiento privado;
- preparación local de Laura a partir de los archivos Piper originales;
- inicialización del motor VITS de sherpa-onnx;
- reproducción PCM con `AudioTrack`;
- selección persistida, muestra de locución, ajuste de velocidad y eliminación de voces no seleccionadas;
- registro del plugin en `MainActivity` y dependencias Android;
- descarga verificada de librerías nativas en la preparación del APK.

No debe confundirse la muestra de voz de Ajustes con navegación por turnos: **la locución todavía no está conectada a instrucciones de ruta en tiempo real**. La versión upstream de Trailence no contiene navegación giro a giro: registra posiciones GPS y administra tracks, pero no produce instrucciones de maniobra. El servicio de voz queda reutilizable para esa integración futura; este cambio no inventa órdenes de giro ni emite avisos falsos. En esta rama también falta completar la validación auditiva de Claude y pruebas en dispositivos reales.

## 6. Compilación y verificación

El workflow de GitHub Actions `RastroX Android` ejecutó bootstrap, pruebas web, build de APK y carga del artefacto. En la ejecución `46660230410` todos los pasos terminaron correctamente, incluidas las pruebas web y `assembleDebug`. Las primeras ejecuciones detectaron errores en el script de personalización (JSON de traducciones y sintaxis Python), que se corrigieron antes de esta ejecución exitosa. El artefacto APK de depuración generado se conserva en GitHub Actions.

Checklist pendiente:
1. repetir CI tras los últimos cambios del selector/servicio de voz;
2. instalar el APK en Android arm64 y comprobar que el motor carga;
3. descargar y probar Daniela, Ald, Claude y Laura en modo avión;
4. verificar pronunciación de topónimos, números, nombres de calles y abreviaturas;
5. validar con escucha humana el perfil de Claude;
6. integrar las locuciones de navegación cuando exista una fuente de instrucciones/indicaciones en el flujo de la app.

## 7. Puntos de integración

- `upstream-customizations/trailence/android/app/src/main/java/org/trailence/RastroXTtsPlugin.java`: plugin Capacitor Android.
- `upstream-customizations/trailence/android/app/src/main/java/com/k2fsa/sherpa/onnx/`: clases Java del motor y configuración VITS, adaptadas desde sherpa-onnx.
- `scripts/download_sherpa_android_runtime.py`: descarga y valida bibliotecas nativas del release oficial.
- `scripts/rastrox.sh`: incorpora el runtime nativo antes de `assembleDebug`.
- `scripts/apply_upstream_customizations.py`: registra el plugin, añade dependencias Android, aplica la pantalla de preferencias y sus traducciones.

Los archivos upstream no se modifican directamente en su submódulo: se reconstruyen desde el commit Trailence fijado y las personalizaciones declaradas en RastroX.
