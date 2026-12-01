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
- El recálculo de una ruta de automóvil no está implementado. El BRouter integrado ofrece perfiles de trekking, fastbike, gravel y MTB.


## Estado de conectividad y carga del mapa online

RastroX refleja ahora los eventos locales `navigator.onLine` de Android para informar si el dispositivo detecta una conexión de red. No ejecuta pings ni consultas de prueba a terceros. Esto permite que el renderizador intente la carga visible de OpenStreetMap y que, ante un fallo de `fetch` por CORS, pruebe el camino de imagen directa del navegador.

**Importante:** `navigator.onLine` no garantiza salida real a Internet; una Wi-Fi sin acceso a Internet puede figurar como red activa. La carga de teselas debe verificarse por separado. Las únicas solicitudes de teselas habilitadas en el navegador son las teselas XYZ PNG visibles del host estándar `tile.openstreetmap.org`; no se habilitan búsquedas, APIs generales ni descargas anticipadas.

Prueba física adicional:
- [ ] Con Wi-Fi activa, confirmar que desaparezca el aviso de dispositivo sin conexión.
- [ ] Abrir Explorar lugares y confirmar que se dibujen teselas de OSM y se mantenga visible la atribución.
- [ ] Desconectar la red y confirmar que el aviso cambie; sin paquete raster local, el fondo cartográfico no debe presentarse como disponible.
- [ ] Volver a conectar y confirmar que el mapa recupere teselas sin reiniciar la app.
- [ ] Con una Wi-Fi conectada pero sin salida a Internet, comprobar que el aviso indique red disponible pero que el mapa comunique/represente que las teselas no cargan.
