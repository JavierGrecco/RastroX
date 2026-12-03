# Plan de validación del APK piloto RastroX

**Objetivo:** llegar a la instalación en teléfono físico con los errores detectables en código, importación de archivos, cálculo de cobertura y compilación ya revisados.

## Qué comprueba automáticamente el preflight offline

Desde **Planificador de viajes → Comprobar preparación offline**, RastroX consulta exclusivamente información local:

1. **Recorrido guardado:** confirma que la ruta seleccionada se haya importado a Mis recorridos en este dispositivo.
2. **Cartografía visual:** toma la capa activa del mapa y consulta la caché para niveles de zoom 12, 14 y 16 (cuando la capa los soporta). La ruta se muestrea cada 100 metros y se comprueban las teselas XYZ requeridas.
3. **Voz:** verifica que la voz seleccionada esté instalada y no requiera conexión. Las voces Android deben ser español latinoamericano offline.
4. **BRouter:** informa si hay una región de ruteo que cubra todo el track. Es una comprobación informativa y opcional: BRouter ofrece perfiles outdoor y no es el motor de rutas de automóvil.

El preflight no descarga nada, no solicita una ruta online ni envía la geometría a ningún servidor. Si la ruta excede el límite de muestreo configurado, no declara la cobertura como completa.

**Listo para probar sin conexión** requiere tres condiciones: track guardado, todas las teselas requeridas encontradas en la capa activa y voz offline apta. No significa que el receptor GPS, el altavoz o la batería hayan sido probados.

## Pruebas automatizadas agregadas

Los specs `rastrox-offline-readiness.utils.spec.ts` y `rastrox-offline-readiness.service.spec.ts` cubren:

- conversión de coordenadas a teselas Web Mercator;
- muestreo de líneas y deduplicación de teselas;
- límites de coordenadas y niveles de zoom;
- rechazo de cobertura parcial por límite de muestreo;
- verificación de que una sola región BRouter cubra el recorrido completo;
- selección de voz instalada, offline y español latinoamericano;
- salida positiva solo cuando ruta, mapa y voz están disponibles;
- falta de track persistido, teselas faltantes y voz que requiere red;
- ausencia de BRouter sin bloquear el seguimiento de una ruta ya guardada.

La CI de RastroX también ejecuta validaciones del script de compilación, FIT Parser, BRouter, pruebas de Trailence/RastroX y generación del APK debug. La configuración Android reemplaza el servicio web por `capacitor/services/network/network.service.ts`; por eso hay pruebas específicas para esa implementación nativa, que usa el plugin de red del dispositivo y no realiza pings remotos.

## Checklist antes de instalar en el teléfono

- [ ] CI termina correctamente y publica el artefacto `RastroX-debug`.
- [ ] El artefacto corresponde al SHA de la rama/PR que se va a probar, no a una ejecución antigua.
- [ ] Instalar el APK de prueba en un dispositivo secundario o aceptar conscientemente la instalación limpia; el backup automático Android está deshabilitado.
- [ ] Abrir el planificador con conexión, introducir un origen y destino de prueba y confirmar explícitamente la consulta externa.
- [ ] Guardar la ruta seleccionada en Mis recorridos.
- [ ] Ejecutar **Comprobar preparación offline** y revisar los faltantes por nivel de zoom.
- [ ] Si faltan teselas, importar un paquete cartográfico legítimo de la zona en la capa que se esté usando y repetir la comprobación.
- [ ] En Ajustes → Voz de navegación, instalar Daniela o Ald, seleccionarla y comprobar una muestra audible.
- [ ] Repetir el preflight y exigir el estado **Listo para probar sin conexión** antes de salir.

## Prueba física de aceptación

La CI no puede probar GPS, audio ni políticas agresivas de batería de cada fabricante. En el primer teléfono:

1. Anotar modelo, fabricante, Android/API, idioma, tamaño de fuente, versión de APK y SHA.
2. Con Wi-Fi, instalar Daniela, seleccionar la voz y reproducir una muestra.
3. Guardar una ruta corta conocida con al menos dos giros y consultar la preparación offline.
4. Activar modo avión, dejar Ubicación encendida y volver a abrir el recorrido desde Mis recorridos.
5. Confirmar que el fondo cartográfico, la línea del track y la posición GPS se muestran; reproducir otra muestra de voz.
6. Iniciar navegación con GPS y voz. Comprobar giros, pausa, reanudación, repetición, desvío y llegada.
7. Bloquear la pantalla durante un tramo seguro y confirmar que GPS, track y voz continúen.
8. Registrar el porcentaje de batería al inicio y al final, precisión GPS, cortes, audio, temperaturas y cualquier cierre inesperado.
9. Repetir en un segundo fabricante Android antes de considerar generalizada la fiabilidad del servicio.

No manipular el teléfono mientras se camina o conduce. Usar un trayecto conocido y seguro.

## Criterio de aprobación del piloto

El APK queda **apto para prueba controlada** cuando CI está verde, el preflight identifica correctamente datos faltantes y el flujo de instalación/importación no produce errores. El producto solo puede declararse **validado en campo** después de completar la prueba física anterior. La etiqueta de preflight no sustituye una comprobación real de señal GPS, audibilidad, cobertura visual ni autonomía.

## Limitaciones conocidas que no deben ocultarse

- El paquete BRouter de Misiones es parcial y no contiene teselas de cartografía.
- Actualmente RastroX no incluye un paquete raster base de Misiones listo para instalar; el usuario debe preparar/importar la cartografía con licencia y atribución compatibles.
- El preflight comprueba las teselas almacenadas en caché para la línea de ruta y tres niveles de zoom; no certifica todos los zooms intermedios ni una franja amplia fuera del recorrido.
- La exportación FIT sin pérdida y el backup completo (fotos y mapas grandes incluidos) siguen siendo trabajo pendiente.
- El recálculo automático por calles está implementado con consentimiento explícito, verificación de la vía más cercana en OpenStreetMap y validación de todos los waytypes de OpenRouteService. Requiere Internet y una clave ORS. No recalcula sobre path, track, footway, steps, ferries, vías privadas ni tipos desconocidos. Sigue pendiente la validación física con GPS real en calles y caminos.


## Navegación inmersiva y recálculo seguro por calles

- Al iniciar navegación GPS de ruta o actividad, el mapa entra una sola vez en pantalla completa. Salir manualmente del modo inmersivo no debe hacer que vuelva a activarse en cada actualización GPS.
- Mientras la navegación está activa y no pausada, Android usa `FLAG_KEEP_SCREEN_ON`. Al pausar o finalizar, libera la bandera para permitir el comportamiento normal de pantalla.
- El control manual de bloqueo de pantalla se oculta mientras la navegación está activa para evitar que desactive accidentalmente la pantalla siempre encendida.
- El recálculo por calles es opt-in en los controles de navegación. La persona elige perfil a pie, bicicleta o conducción y recibe aviso claro de que se comparte la posición puntual y el destino con Overpass y OpenRouteService. No hay consultas de ubicación en segundo plano cuando no se activa esta función.
- Solo se inicia una solicitud después de una desviación confirmada por GPS, con precisión de hasta 15 m y muestra de menos de 45 segundos. También existe la acción manual “Recalcular ahora por calles” cuando la opción está activada.
- La verificación de vía consulta la geometría de los tramos más cercanos; si el tipo más cercano es sendero, huella, track, footway o vía privada, no se recalcula. La alternativa ORS debe estar compuesta únicamente por los waytypes permitidos para el perfil; si faltan datos o algo no coincide, se mantiene el recorrido original.
- La actividad GPS libre sin ruta de destino no puede recalcular turn-by-turn; sí mantiene el registro y la voz de actividad. Para auto-recalcular necesita existir una ruta activa y un destino.

Prueba en emulador / CI:
- [ ] Instalar, arrancar y navegar sin cierre fatal.
- [ ] Verificar apertura del mapa en pantalla completa al iniciar navegación.
- [ ] Salir manualmente de pantalla completa y confirmar que la siguiente actualización GPS no la vuelva a abrir.
- [ ] Finalizar navegación y comprobar que el modo normal se restaure.
- [ ] Confirmar el estado de `FLAG_KEEP_SCREEN_ON` durante inicio/reanudación y su liberación al pausar/finalizar.
- [ ] Ejecutar pruebas unitarias de clasificación waytype y de la vía pública más cercana frente a una senda paralela.

Prueba física pendiente:
- [ ] Caminar/trotar por calles urbanas y verificar recálculo con desvío real.
- [ ] Repetir en bicicleta por calle y ciclovía.
- [ ] Repetir en calles de una ruta de conducción; nunca probar mientras se conduce manipulando el teléfono.
- [ ] Seguir un sendero, huella o track rural cercano a calles y confirmar que no se proponga automáticamente una ruta vial.
- [ ] Comprobar manualmente “Recalcular ahora por calles” y que el track original se conserve si la verificación falla.
- [ ] Medir batería, temperatura, precisión GPS y comportamiento de pantalla en varios fabricantes Android.


## Estado de conectividad y carga del mapa online

RastroX refleja ahora los eventos locales `navigator.onLine` de Android para informar si el dispositivo detecta una conexión de red. No ejecuta pings ni consultas de prueba a terceros. Esto permite que el renderizador intente la carga visible de OpenStreetMap y que, ante un fallo de `fetch` por CORS, pruebe el camino de imagen directa del navegador.

**Importante:** `navigator.onLine` no garantiza salida real a Internet; una Wi-Fi sin acceso a Internet puede figurar como red activa. La carga de teselas debe verificarse por separado. Las únicas solicitudes de teselas habilitadas en el navegador son las teselas XYZ PNG visibles del host estándar `tile.openstreetmap.org`; no se habilitan búsquedas, APIs generales ni descargas anticipadas.

Prueba física adicional:
- [ ] Con Wi-Fi activa, confirmar que desaparezca el aviso de dispositivo sin conexión.
- [ ] Abrir Explorar lugares y confirmar que se dibujen teselas de OSM y se mantenga visible la atribución.
- [ ] Desconectar la red y confirmar que el aviso cambie; sin paquete raster local, el fondo cartográfico no debe presentarse como disponible.
- [ ] Volver a conectar y confirmar que el mapa recupere teselas sin reiniciar la app.
- [ ] Con una Wi-Fi conectada pero sin salida a Internet, comprobar que el aviso indique red disponible pero que el mapa comunique/represente que las teselas no cargan.

## Smoke automatizado del emulador Android (CI)

La ejecución [RastroX Android #572](https://github.com/JavierGrecco/RastroX/actions/runs/47140581628), del 3 de diciembre de 2026 y sobre el commit `16e5a43d41f23efab3010e11bb5091d7e224f6f7`, terminó en `success`. Corrió en un emulador Android 15 / API 35 (`google_apis`, x86_64) con KVM y superficie gráfica activa; el APK continúa compilándose con target SDK 36.

La ejecución comprobó:

- Suite web de Trailence/RastroX: **114/114 tests exitosos**.
- FIT Parser: codegen, type-check y **372/372 tests exitosos** (33 archivos); BRouter: suite Gradle correcta.
- Validación de baseline de seguridad Android, compilación e instalación del APK debug: **PASS**.
- Arranque del emulador en **25,2 s**, inicio de RastroX y disponibilidad de Chrome DevTools para el WebView.
- Crash controlado del renderer Chromium y recuperación/reconexión de la app: **PASS**.
- Regresión determinista del fallback del mapa: **4/4** imágenes de tesela del escenario cargadas; 8 fallos de `fetch()` inducidos por el test y 8 respuestas directas de imagen: **PASS**.
- Capturas de inicio y mapa de 480 × 800 px aprobadas: **99,64 %** y **99,34 %** de píxeles no negros, respectivamente.

**Alcance de esta evidencia:** el test intercepta las solicitudes de teselas y responde con PNG sintéticas. Comprueba el fallback del navegador y la recuperación del WebView, pero **no verifica la descarga real desde OpenStreetMap ni demuestra cartografía offline instalada**. Tampoco sustituye las pruebas físicas de GPS, audio/TTS, batería, continuidad con pantalla apagada ni políticas de ahorro de cada fabricante. Esas comprobaciones siguen pendientes en el checklist de campo.

Artefactos de la ejecución:

- [Evidencia del emulador (capturas, JSON y logs)](https://github.com/JavierGrecco/RastroX/actions/runs/47140581628/artifacts/15745132136)
- [APK debug](https://github.com/JavierGrecco/RastroX/actions/runs/47140581628/artifacts/15744947134)
