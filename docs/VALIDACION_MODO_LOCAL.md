# Validación del modo local de RastroX

Este documento separa la validación automática de CI de las pruebas que requieren ejecutar la aplicación en un dispositivo o navegador real. No marca como probado aquello que todavía no se ejecutó manualmente.

## Garantías implementadas

- Inicio con sesión anónima local cuando no existe una sesión guardada.
- El servicio de conectividad deja el estado de servidor e Internet en `false` y no realiza pings.
- La sincronización programada y manual con el backend está desactivada.
- La importación desde URL y el enriquecimiento posterior de fuentes/elevaciones están desactivados.
- Las solicitudes HTTP de Angular, `fetch` y el cliente HTTP nativo rechazan destinos de red externos o APIs.
- La política CSP limita conexiones, imágenes, fuentes y workers al origen local y recursos empaquetados.
- El service worker se desactiva y las teselas de mapas nuevas no se descargan.
- GPX, TCX, KML, KMZ y FIT se procesan en el dispositivo.
- El parser FIT se carga desde el submódulo completo `upstream/fit-parser`, no desde un paquete npm.

## Validación automática

- [x] El bootstrap inicializa Trailence y FIT Parser en sus commits fijados.
- [x] El customizer aplica las adaptaciones locales de navegador y red, y elimina el permiso Android `INTERNET`.
- [x] La suite propia del parser FIT valida perfil generado, tipos y mensajes binarios.
- [x] La suite web de RastroX incluye pruebas FIT de CRC, coordenadas, altitud, timestamps, vueltas, métricas deportivas y archivos concatenados.
- [x] La compilación del APK Android termina correctamente y se publica como artefacto de CI.
- [x] El APK empaquetado se inspecciona con `aapt` y no declara `android.permission.INTERNET`.
- [ ] El APK resultante se instala y se abre en un dispositivo físico.

El estado actualizado de las pruebas automáticas se publica en [GitHub Actions](https://github.com/JavierGrecco/RastroX/actions).

## Prueba manual en modo avión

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
12. Repetir la apertura, grabación y consulta con el modo avión desactivado. RastroX no debe iniciar sincronización ni consultas externas.

## Evidencia a registrar

Para cerrar la validación manual anotar:

- Dispositivo, versión Android y versión de RastroX.
- Confirmación de que el modo avión estuvo activo durante las pruebas offline.
- Resultado de grabación GPS, persistencia tras reinicio e importación/exportación de formatos.
- Resultado de la comprobación de tráfico saliente (Network Profiler, proxy de diagnóstico o captura de tráfico del dispositivo).
- Resultado de APK y hash del archivo instalado.

