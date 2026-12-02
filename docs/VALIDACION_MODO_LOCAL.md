# Validación del modo local de RastroX

Este documento separa la validación automática de CI de las pruebas que requieren ejecutar la aplicación en un dispositivo o navegador real. No marca como probado aquello que todavía no se ejecutó manualmente.

## Garantías implementadas

- Inicio con sesión anónima local cuando no existe una sesión guardada.
- El servicio de conectividad deja el estado de servidor e Internet en `false` y no realiza pings.
- La sincronización programada y manual con el backend está desactivada.
- La importación desde URL y el enriquecimiento posterior de fuentes/elevaciones están desactivados.
- Las solicitudes HTTP de Angular, `fetch`/XHR y el cliente HTTP nativo estándar rechazan destinos de red externos o APIs.
- La política CSP limita conexiones, imágenes, fuentes y workers del WebView al origen local y recursos empaquetados.
- Hay dos operaciones online dedicadas, iniciadas por el usuario: `RastroxTripPlugin` para planificar viajes tras aceptar el envío de origen/destino y consultas externas (hosts/rutas permitidos en código, sin seguir redirecciones), y `RastroXTtsPlugin` para descargar un modelo de voz seleccionado desde el catálogo fijo de Ajustes (URLs de origen y hashes fijados; sin URLs arbitrarias ni descargas automáticas).
- El service worker se desactiva y las teselas de mapas nuevas no se descargan.
- GPX, TCX, KML, KMZ y FIT se procesan en el dispositivo.
- El parser FIT se carga desde el submódulo completo `upstream/fit-parser`, no desde un paquete npm.
- El servicio GPS en primer plano se inicia desde una acción visible del usuario, muestra notificación persistente y no solicita `ACCESS_BACKGROUND_LOCATION`; el servicio no está exportado.
- WebView debugging se limita a builds `DEBUG`; HTTP cleartext se niega globalmente.
- `REQUEST_INSTALL_PACKAGES` no se declara: RastroX no es un administrador de APKs.
- Auto Backup está desactivado para los datos locales de actividad/ubicación; exportar recorridos antes de desinstalar o cambiar de equipo.

## Validación automática

- [x] El bootstrap inicializa Trailence y FIT Parser en sus commits fijados.
- [x] El customizer aplica las adaptaciones locales y conserva `INTERNET` para los dos puentes nativos opt-in: planificación de viajes y descargas verificadas de voces; elimina reglas de los flavors que lo quitaban.
- [x] La suite propia del parser FIT valida perfil generado, tipos y mensajes binarios.
- [x] La suite web de RastroX incluye pruebas FIT de CRC, coordenadas, altitud, timestamps, vueltas, métricas deportivas y archivos concatenados.
- [x] La compilación del APK Android termina correctamente y se publica como artefacto de CI.
- [x] El build inspecciona con `aapt` que el APK declara `android.permission.INTERNET`, necesario para los plugins nativos opt-in de viajes y voz. Las llamadas genéricas del WebView siguen bloqueadas por interceptores y CSP.
- [ ] El APK resultante se instala y se abre en un dispositivo físico.

El estado actualizado de las pruebas automáticas se publica en [GitHub Actions](https://github.com/JavierGrecco/RastroX/actions).

## Prueba manual en modo avión

Preparación previa, con Wi-Fi: instalar la app, descargar desde Ajustes → Voz de navegación al menos Daniela o Ald, seleccionarla y confirmar que la muestra se escucha. Esta descarga inicial necesita conexión. No elegir una voz Android que indique que requiere red. Después activar modo avión y ejecutar las comprobaciones siguientes; mantener habilitada la ubicación del teléfono.

Ejecutar con una instalación limpia y también con datos ya guardados:

1. Activar modo avión antes de abrir RastroX.
2. Abrir la aplicación y comprobar que entra al espacio local sin pedir registro ni iniciar sesión remota.
3. Grabar un recorrido GPS, pausarlo, reanudarlo y guardarlo. La captura GPS debe seguir funcionando sin Internet.
4. Crear, editar, borrar y volver a abrir destinos guardados.
5. Abrir recorridos y colecciones ya almacenados; editar nombre, descripción y waypoints.
6. Importar archivos GPX, TCX, KML y KMZ desde el almacenamiento local.
7. Importar archivos FIT individuales y FIT dentro de ZIP. Revisar altitud, tiempos, segmentos por vuelta y waypoints de curso.
8. Revisar las métricas FIT que la aplicación conserva: frecuencia cardíaca, cadencia, potencia, temperatura, velocidad y campos de desarrollador.
9. Exportar un recorrido a GPX, importarlo otra vez y comprobar que las métricas y el resumen FIT sobreviven al ciclo.
10. Cerrar forzosamente RastroX, volver a abrirlo y confirmar que los datos siguen disponibles.
11. Abrir una zona de mapa previamente almacenada: debe mostrar las teselas locales. Abrir una zona sin teselas: debe quedar sin mapa o usar una tesela local de menor zoom, sin intentar descargar.
12. Repetir la apertura, grabación y consultas con el modo avión desactivado. RastroX no debe iniciar sincronización ni consultas externas por sí solo.
13. Abrir Planificación de viajes sin aceptar la confirmación: no debe enviar origen, destino ni consultas. Aceptarla y verificar que solo se invoquen los proveedores/hosts habilitados.
14. Configurar una clave de un proveedor, ejecutar la consulta, comprobar que la clave nunca aparece en logs ni en JavaScript y confirmar que una respuesta HTTP 3xx no se sigue hacia otro host.
15. Con la planificación online desactivada, verificar que la grabación, la biblioteca, los destinos y los mapas/segmentos ya descargados continúan funcionando en modo avión.
16. Abrir Ajustes → Voz de navegación y repetir la muestra de la voz RastroX instalada. Confirmar que se oye en modo avión y que la selección continúa guardada.
17. Iniciar navegación sobre un track conocido y comprobar al menos una instrucción hablada con el modo avión activo. Una voz no instalada no puede descargarse durante esta fase offline.

## Evidencia a registrar

Para cerrar la validación manual anotar:

- Dispositivo, versión Android y versión de RastroX.
- Confirmación de que el modo avión estuvo activo durante las pruebas offline.
- Resultado de grabación GPS, persistencia tras reinicio e importación/exportación de formatos.
- Resultado de la comprobación de tráfico saliente (Network Profiler, proxy de diagnóstico o captura de tráfico del dispositivo).
- Resultado de APK y hash del archivo instalado.

