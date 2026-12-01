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

## BRouter: fuente completa incorporada y validada; runtime pendiente

- Proyecto: https://github.com/abrensch/brouter
- Ruta: `upstream/brouter/`
- Versión fijada: `v1.7.10`
- Commit fijado: `4d2639af77ea5ed9c30d3e400764eb6f9e8522da`
- Licencia: MIT; se conserva el `LICENSE` original y se copia el aviso a los recursos legales de RastroX.

El submódulo contiene el repositorio completo: `brouter-core`, `brouter-mapaccess`, `brouter-util`, `brouter-expressions`, `brouter-codec`, `brouter-map-creator`, `brouter-server`, la app Android upstream, documentación, perfiles y pruebas. La CI ejecuta `./gradlew --no-daemon test` usando el Gradle Wrapper de BRouter. Al no crear `local.properties` dentro del submódulo, esa validación compila y prueba los módulos Java sin incluir la app Android independiente de BRouter.

**Integración Android completada en esta fase:** el build genera los JAR de los cinco módulos Java runtime y los agrega al `app/libs` de Trailence; copia los perfiles base y `lookups.dat` a los assets privados de la app; registra un plugin Capacitor `RastroxBRouter` con `getStatus()` y `calculateRoute()`. La llamada de cálculo recibe coordenadas validadas, acepta únicamente los perfiles permitidos (`trekking`, `fastbike`, `gravel`, `mtb`), devuelve GeoJSON y métricas y se ejecuta en un hilo dedicado. No hay fallback de red. La aplicación Android independiente de BRouter no se incluye.

**Límite funcional restante:** aún no existe en RastroX el importador de paquetes de segmentos regionales `.rd5` ni una pantalla de planificación conectada a este servicio. Por tanto el motor nativo queda embebido y disponible por API, pero no puede generar recorridos reales hasta instalar los segmentos. El plugin falla de forma explícita si no hay perfiles o segmentos y nunca simula una ruta.

Siguiente integración funcional:
1. exponer los módulos runtime (`core`, `mapaccess`, `util`, `expressions`, `codec`) mediante una capa Java/Android local y un plugin Capacitor;
2. mantener perfiles RastroX independientes para trekking, bici de ruta, gravel, MTB y motorizados, con restricciones explícitas por modalidad;
3. producir segmentos `.rd5` desde PBF OSM regionales mediante `map-creator`, versionados como paquetes externos de datos y no dentro del APK;
4. importar y verificar dichos paquetes de forma local, incluyendo región, fecha, fuente y atribución;
5. devolver geometría y métricas al modelo Trailence para edición, análisis y exportación.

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
