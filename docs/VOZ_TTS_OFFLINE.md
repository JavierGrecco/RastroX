# Voz y síntesis de voz offline en RastroX

**Estado:** decisión técnica inicial y auditoría de voces, 2026-12-01.  
**Rama:** `feat/tts-offline-latino`.

## 1. Qué hay hoy en el proyecto

RastroX integra Trailence v2.3.3 como submódulo y conserva las diferencias propias en `upstream-customizations/trailence/` y en el script de personalización. En el código versionado de `main` no encontré un motor TTS propio, modelos de voz ni un catálogo descargable de voces. Trailence aporta GPS, mapas y tracks; no aporta un paquete de voces latinoamericanas listo para reutilizar.

La preferencia regional `es-419` por sí sola no garantiza una voz latinoamericana instalada. Android puede tener varias voces por idioma y cada voz puede requerir red. La aplicación debe inspeccionar cada voz concreta, no asumir que la primera voz cuyo idioma sea español sirve.

## 2. Decisión recomendada: motor local + catálogo propio

Propongo integrar **sherpa-onnx** como motor de inferencia offline para Android y usar modelos Piper compatibles como paquetes de voz descargables.

- El motor sherpa-onnx funciona en Android sin conexión y su código se distribuye bajo Apache-2.0.
- Cada modelo conserva su propia licencia. La licencia del motor no convierte las voces en Apache ni permite ignorar sus condiciones.
- Los modelos deben descargarse bajo demanda, guardarse en el almacenamiento privado de RastroX y verificarse por SHA-256. No conviene meter cuatro modelos neuronales en el APK base: aumenta mucho el tamaño y obliga a todos a instalar voces que quizá no quieran.
- No recomiendo integrar directamente `piper-kotlin` en esta aplicación sin una decisión de licencia: su aplicación de referencia declara GPL-3.0. sherpa-onnx ofrece una alternativa Apache-2.0 para el runtime; igualmente hay que auditar las bibliotecas nativas y los modelos concretos.

Referencias técnicas:
- [sherpa-onnx: proyecto y soporte offline/Android](https://github.com/k2-fsa/sherpa-onnx)
- [sherpa-onnx: APKs de motor TTS y licencias de modelos](https://k2-fsa.github.io/sherpa/onnx/tts/apk-engine.html)
- [sherpa-onnx: API Kotlin de TTS](https://github.com/k2-fsa/sherpa-onnx/blob/master/sherpa-onnx/kotlin-api/Tts.kt)
- [piper-kotlin: motor Android y licencia de su aplicación](https://github.com/piper-tts-apps/piper-app-android)

## 3. Catálogo inicial investigado

Estos son candidatos reales con fonemizador `es-419`; no todos están autorizados para cualquier forma de distribución. El estado de género indica lo que informa el catálogo consultado, no una inferencia hecha por RastroX.

| Opción | Variante | Perfil | Calidad publicada | Licencia del modelo | Estado |
|---|---|---|---|---|---|
| Daniela | Argentina (`es_AR`) | Femenina | Alta | MIT | Candidata preferida; voz argentina y licencia abierta |
| Laura | México (`es_MX`) | Femenina | Alta | CC BY-NC 4.0 | Solo pruebas/no comercial; no incluir como voz estándar distribuible sin resolver la restricción |
| Ald | México (`es-419`) | Masculina | Media | MIT | Candidata abierta |
| Claude | México (`es-419`) | Masculina por confirmar | Alta | MIT | Candidato; validar género, pronunciación y calidad escuchando la muestra antes de exponerlo como perfil masculino |

Fuentes de fichas y licencias:
- [Daniela — español argentino, fonemas es-419, MIT](https://piperhub.org/es/model/daniela-spanish-ar-high/)
- [Laura — español mexicano, femenina, CC BY-NC 4.0](https://piperhub.org/es/model/laura-mexican-spanish-high/)
- [Ald — español mexicano, modelo medio, MIT](https://piperhub.org/es/model/ald-spanish-mx-medium/)
- [Claude — español mexicano, alta, MIT](https://piperhub.org/es/model/claude-spanish-mx-high-piper-voices/)
- [Catálogo de modelos españoles Piper](https://piperhub.org/es/voices/language/es/)

### Resultado de la auditoría

Hay una base viable para empezar, pero **todavía no puedo certificar cuatro voces latinoamericanas (dos femeninas y dos masculinas) con licencias abiertas y género verificado**. Daniela y Ald son los puntos de partida más claros. Claude necesita una escucha/validación humana de su perfil y Laura tiene una restricción no comercial. Otros modelos comunitarios encontrados tienen licencia no indicada: no los incorporaría a una versión distribuible.

Por eso el catálogo de producción debe separar tres estados: disponible, requiere aceptación/condición de licencia, y pendiente de validación. No presentar como descargable una voz que no haya superado ambos controles.

## 4. Reglas de idioma y fallback

La selección del motor Android nativo debe enumerar las voces disponibles y filtrar por locale y conectividad. La API de Android expone las voces y permite comprobar si una voz exige conexión de red.

Política estricta inicial:
1. Aceptar únicamente locales regionales autorizados, por ejemplo `es-419`, `es-AR` y `es-MX`; ampliar la lista solo después de escuchar y aprobar esa variante.
2. Excluir `es-ES` y variantes de España. No aceptar `es` sin región como equivalente automático a español latinoamericano.
3. En modo sin conexión, exigir que el motor/modelo no requiera conexión. No basta con que el idioma coincida.
4. Prioridad: voz RastroX descargada y elegida por el usuario; luego voz Android instalada que cumpla exactamente el filtro regional y offline; en otro caso, informar que falta una voz compatible y ofrecer instalar una. **Nunca cambiar silenciosamente a español de España.**
5. Si la voz seleccionada deja de estar disponible, conservar la preferencia y mostrar el problema; no reemplazarla silenciosamente por otra voz.

Referencia Android: [TextToSpeech y Voice](https://developer.android.com/reference/android/speech/tts/TextToSpeech).

## 5. Experiencia de usuario propuesta

En Ajustes → Navegación por voz:

- Cuatro espacios de selección: **Mujer 1**, **Mujer 2**, **Hombre 1**, **Hombre 2**. Los nombres visibles deben ser nombres de voz/variante, no etiquetas de género como único identificador.
- Cada tarjeta muestra país/variante, calidad, tamaño de descarga, licencia y estado (no descargada, descargando, lista o no compatible).
- Botón **Escuchar muestra** antes de elegir y **Descargar voz** cuando corresponda.
- Selector de voz preferida, velocidad de lectura y botón para detener la locución.
- Guardar la preferencia en el perfil local del dispositivo; no exigir cuenta ni backend.
- Permitir quitar modelos descargados sin borrar la preferencia de forma silenciosa.

Las cuatro tarjetas deben aparecer cuando existan cuatro modelos aprobados. Mientras la auditoría no los complete, la aplicación mostrará solo las opciones legal y técnicamente habilitadas e informará qué perfiles faltan; no inventará voces ni reutilizará una misma voz con otro nombre.

## 6. Implementación por etapas

1. Incorporar el runtime Android offline con una versión fijada de sherpa-onnx y el puente Capacitor de RastroX.
2. Añadir un catálogo versionado que incluya ID, locale regional, perfil vocal validado, licencia, URL de origen, hashes SHA-256 y tamaño.
3. Implementar descarga reanudable, verificación de integridad, almacenamiento privado, eliminación y progreso.
4. Incorporar el selector y las muestras al panel de ajustes, guardando la opción elegida en el modo local.
5. Integrar la reproducción de instrucciones con cola, interrupción y liberación de recursos.
6. Añadir pruebas: sin red, sin modelo, hash incorrecto, voz Android `es-ES`, voz genérica `es`, cambio de voz, interrupción y reinicio de la aplicación.
7. Compilar el APK y probarlo en dispositivos Android reales de distintas versiones y arquitecturas antes de declarar la función terminada.

**Criterio de aceptación:** cuatro voces diferenciadas, dos femeninas y dos masculinas, latinoamericanas, descargables, probadas y con licencia compatible; locución funcional en modo avión; cero fallback silencioso a `es-ES`.

## 7. Alcance de este cambio

Este documento deja registrada la investigación y la arquitectura propuesta en una rama separada. No agrega todavía binarios de modelos, no cambia el APK y no afirma que la síntesis offline esté implementada o probada. La integración nativa y la selección visual deben hacerse como la siguiente unidad de desarrollo, una vez que estén cerradas la validación de las cuatro voces y la auditoría de licencias.

## 8. Puntos de integración ya localizados

La revisión del upstream fijado identifica los puntos concretos para implementar el siguiente incremento:

- **Interfaz:** `src/app/pages/preferences/preferences.page.html` y `preferences.page.ts`. La pantalla ya reúne las preferencias de usuario; el selector de voz debe agregarse como sección de navegación/locución, sin crear otra pantalla de ajustes.
- **Código RastroX:** los archivos propios se agregan bajo `upstream-customizations/trailence/`; `scripts/apply_upstream_customizations.py` los copia al submódulo durante bootstrap/build.
- **Puente Android:** `android/app/src/main/java/org/trailence/MainActivity.java` registra los plugins Capacitor nativos. El plugin de voz se registra allí y expone al frontend operaciones pequeñas: listar voces, descargar/eliminar modelo, seleccionar, sintetizar y detener.
- **Persistencia:** guardar el ID de voz y la velocidad en configuración local del dispositivo; el runtime y los modelos no necesitan cuenta ni backend.
- **Aislamiento:** mantener los modelos y el reproductor en un servicio RastroX separado. Las instrucciones de ruta deben consumir esa interfaz, no llamar directamente a una voz global de WebView.

El PR actual registra esta arquitectura y la auditoría. La siguiente implementación debe fijar una versión de runtime, cerrar el catálogo de cuatro modelos y después añadir el puente y los controles; no se deben copiar librerías nativas ni modelos al repositorio hasta fijar versiones, ABI y licencias.

