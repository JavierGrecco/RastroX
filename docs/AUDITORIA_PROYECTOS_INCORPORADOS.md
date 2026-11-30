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

## BRouter: candidato para navegación local

BRouter es un motor Java/Android de ruteo OSM offline con conciencia de elevación y licencia MIT. Aporta motor, perfiles de coste y un formato regional de segmentos .rd5. El repositorio debe integrarse como un todo, pero no alcanza con añadir el submódulo: el motor runtime necesita brouter-core, mapaccess, util, expressions y codec; la generación regional de segmentos usa map-creator y herramientas de preparación.

La decisión arquitectónica propuesta:
1. integrar el repositorio completo como submódulo fijado;
2. compilar los módulos runtime dentro de Android;
3. exponer el cálculo mediante un plugin Capacitor local;
4. generar segmentos para Misiones y el sur de Brasil desde PBF regionales;
5. empaquetar perfiles diferenciados (trekking, carretera, gravel, MTB, moto/automóvil donde proceda);
6. almacenar las rutas resultantes en el mismo modelo de recorridos.

El perfil river.brf del proyecto no debe confundirse con un perfil de kayak certificado: la evaluación acuática necesita obstáculos, rápidos, caudal y datos locales. BRouter tampoco sustituye una carta náutica.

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
