# Auditoría de capacidades upstream y hoja de ruta de integración

## Trailence: capacidades disponibles en el upstream

RastroX utiliza la aplicación completa Trailence como base. Las funciones que ya existen y se aprovechan incluyen almacenamiento local, grabación y edición de recorridos, colecciones, segmentos, waypoints, fotografías georreferenciadas, perfil altimétrico, distancia y estadísticas de elevación, POI y estadísticas OSM. La mejora de RastroX debe extender estos modelos, no duplicarlos.

Otras capacidades que conviene explotar más:
- estadísticas por superficie y tipo de vía para clasificar caminos;
- elevación por punto y perfil para evaluar subida/bajada;
- POI y capas OSM para reconocer agua, senderos, saltos, campings y accesos;
- fotos georreferenciadas asociadas a un tramo o lugar;
- datos offline y almacenamiento por capas.

## FIT Parser: integración de fuente y cobertura funcional

El repositorio completo jimmykane/fit-parser está versionado como submódulo en upstream/fit-parser, y RastroX importa el código TypeScript local. No usamos el paquete npm fit-file-parser en tiempo de ejecución.

La CI ejecuta las pruebas originales del parser, el chequeo de tipos y la verificación de generación de perfil. RastroX también tiene sus propias pruebas de conversión FIT.

Se aprovechan el lector estricto, CRC, parser, perfil estático, tablas de enums, fabricante, productos Garmin, deporte/subdeporte, decoder, encoder para pruebas, campos raw de desarrollador, campos no mapeados, mensajes raw y archivos FIT concatenados.

Todavía falta explotar mejor el proyecto:
- mostrar al usuario los sensores y estadísticas FIT en dashboards de actividad;
- preservar y exportar los mensajes raw y los campos de desarrollador con una estrategia de tamaño/versionado;
- identificar los dispositivos y deportes en la interfaz;
- usar campos FIT para comparar el rendimiento y calibrar dificultad.

La integración de fuente del proyecto es completa; no todas sus capacidades están todavía visibles como funciones de producto.

## BRouter: runtime Android integrado; paquete regional inicial generado

- Proyecto: https://github.com/abrensch/brouter
- Ruta: `upstream/brouter/`
- Versión fijada: `v1.7.10`
- Commit fijado: `4d2639af77ea5ed9c30d3e400764eb6f9e8522da`
- Licencia: MIT; se conserva el `LICENSE` original y los avisos en los recursos legales de RastroX.

El submódulo conserva el repositorio completo, incluidas las librerías runtime, map creator, servidor, aplicación Android upstream, perfiles, documentación y pruebas. El APK principal compila e incluye los cinco módulos Java necesarios: `brouter-core`, `brouter-mapaccess`, `brouter-util`, `brouter-expressions` y `brouter-codec`. No incorpora la aplicación Android independiente de BRouter.

**Integración Android implementada:**
- plugin Capacitor `RastroxBRouter` para estado del motor, importación de segmentos regionales y cálculo de rutas;
- perfiles locales `trekking`, `fastbike`, `gravel` y `mtb`, junto con `lookups.dat`;
- herramientas de mapa para importar paquetes regionales `.rd5` y calcular rutas offline;
- validación de versión, región, bounding box, tamaños, SHA-256, atribución y rollback al sustituir una región;
- cálculo sin fallback remoto y guardado opcional de la geometría como GPX 1.1 editable/exportable en **Mis recorridos**.

**Paquete regional Misiones generado en CI:** el workflow descargó los segmentos oficiales `W60_S30.rd5` y `W55_S30.rd5`, verificó fecha y tamaños publicados y generó el ZIP regional. El artefacto disponible es [RastroX-BRouter-Misiones](https://github.com/JavierGrecco/RastroX/actions/runs/46557423608/artifacts/15444630138) (artefacto de Actions ID `15444630138`, vence el 31/12/2026). El ZIP interno generado mide 49.254.150 bytes. El build Android con el runtime integrado pasó en [CI Android](https://github.com/JavierGrecco/RastroX/actions/runs/46557423577).

**Lo que CI demuestra y lo que todavía no:** CI valida la compilación de los módulos Java, las pruebas upstream de BRouter, la generación del paquete y la compilación del APK. No demuestra por sí sola que el ZIP ya esté importado en el teléfono ni sustituye una prueba GPS/ruta real en el dispositivo. La importación del usuario y el cálculo offline quedan disponibles después de instalar el paquete regional. La cobertura inicial tiene límites aproximados `[-57.5, -28.5, -53.5, -25.5]`; todavía no es cobertura integral de Argentina o Brasil.

Siguiente validación: instalar el APK en Android, importar el ZIP Misiones, comprobar el estado de la región y calcular recorridos de referencia que incluyan zonas próximas a los límites del recorte. El motor no ofrece todavía recálculo dinámico al desviarse ni sustituye navegación vial con advertencias de seguridad.

El perfil `river.brf` de BRouter no es una certificación de seguridad acuática: kayak y navegación requieren obstáculos, rápidos, caudal, profundidad y datos locales verificados. BRouter tampoco sustituye una carta náutica.

## Otras posibilidades

| Proyecto / datos | Valor | Decisión |
|---|---|---|
| Copernicus DEM GLO-30/GLO-90 | altitud global, perfil de terreno y elevación para GPX | preparar un paquete DEM regional |
| OpenSeaMap | marcas y datos náuticos de OSM | capa opcional con ODbL/CC BY-SA y atribución |
| Mapsforge | mapas vectoriales offline para Android; hay prototipo Kotlin | estudiar integración nativa con el mapa activo |
| Organic Maps | búsqueda y navegación vectorial offline muy completas, pero renderer, app y licencia GPL implican duplicación/arquitectura nueva | no incorporar todavía |

## No todo código presente está en el APK principal

El directorio app/ contiene un prototipo Kotlin archivado con un motor de guiado, biblioteca de mapas Mapsforge, base local de lugares y grabación. La app Android que hoy compila CI es la aplicación Trailence personalizada bajo upstream/trailence-front/android. Las utilidades Kotlin archivadas son referencia para portar, no funcionalidad entregada al usuario.

## Cómo se aprovechan los datos

- Las rutas de Wikiloc se descubren mediante páginas públicas y enlaces.
- El usuario importa archivos GPX que tenga derecho a utilizar.
- Los PBF regionales OSM son una base cartográfica abierta bajo ODbL, con atribución y obligaciones de licencia.
- Las teselas de tile.openstreetmap.org no se deben descargar masivamente para crear paquetes offline.
- El DEM Copernicus exige conservar la atribución indicada por la fuente.
- Las fichas de pesca se mantienen en el almacenamiento local del usuario.
