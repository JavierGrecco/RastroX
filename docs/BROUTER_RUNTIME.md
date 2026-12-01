# BRouter runtime local en Android

## Qué se integra

RastroX usa el repositorio completo `upstream/brouter/`, fijado a `v1.7.10` / `4d2639af77ea5ed9c30d3e400764eb6f9e8522da` (MIT). El APK principal no incorpora la aplicación Android separada de BRouter.

Durante `./scripts/rastrox.sh build-debug` se compilan los módulos Java `brouter-core`, `brouter-mapaccess`, `brouter-util`, `brouter-expressions` y `brouter-codec`. Sus JAR se copian a `upstream/trailence-front/android/app/libs/`, que ya es consumido por el build Android de Trailence. Los módulos de preparación de mapas, servidor y app upstream permanecen fuera del APK.

La compilación también copia los perfiles `.brf` del commit fijado y `lookups.dat` a los assets locales del APK. Al iniciar el plugin, los perfiles se instalan en el directorio privado:

- `files/rastrox/brouter/profiles2/`
- `files/rastrox/brouter/regions/<id>/region.json`
- `files/rastrox/brouter/regions/<id>/segments4/`

Los perfiles empaquetados y habilitados por esta primera versión son `trekking`, `fastbike`, `gravel` y `mtb`. No se habilitan todavía perfiles motorizados: su configuración requiere revisar restricciones y accesos regionales.

## API Capacitor

Nombre registrado: `RastroxBRouter`.

- `getStatus()`: informa versión del motor, perfiles disponibles, cantidad de archivos `.rd5` instalados y si hay cobertura.
- `calculateRoute({startLat, startLon, endLat, endLon, regionId, profile, timeoutSeconds})`: ejecuta BRouter en un executor local de un solo hilo y devuelve GeoJSON, distancia, ascenso, tiempo formateado, región, fecha de datos y atribución.
- Cada región vive en su propio directorio `regions/<id>/segments4`; los datos de dos fechas o extractos nunca se combinan. Si hay más de una región, la llamada debe identificarla explícitamente.

El puente TypeScript está en `RastroxBRouterService`. Solo funciona en Android. En web no se sustituye por un servicio remoto. Se validan rangos de coordenadas, perfil permitido y tiempo máximo de ejecución (5–60 segundos).

## Importación de segmentos regionales

El menú del mapa ofrece **Importar región BRouter** y **Calcular ruta offline**. El segundo solicita región y perfil, toma inicio/destino mediante dos toques en el mapa y dibuja la ruta sobre Leaflet. Después ofrece guardarla en la colección local **Mis recorridos**. Al guardar, el GeoJSON se convierte a GPX 1.1 conservando elevación, actividad, perfil, región, fecha de datos y atribución; se reutiliza `importGpx()` y el modelo Track de Trailence, por lo que la ruta queda disponible para edición y exportación.

El plugin nativo ofrece `importSegmentsPack()`, que abre el selector de documentos Android. El importador exige un manifiesto `rastrox-brouter-pack.json`, versión y motor compatibles, región con límites válidos, fuente y fecha, licencia ODbL-1.0, atribución OpenStreetMap, entre 1 y 32 archivos y checksums SHA-256. Cada segmento tiene un máximo de 256 MiB y el paquete un máximo total de 1 GiB. Los archivos se escriben primero en una carpeta temporal, se verifican y solo después se renombran al directorio privado; ante error, se restauran los archivos previos.

El generador de paquetes está en `scripts/create_rastrox_brouter_pack.py`. El primer pipeline regional está en `scripts/fetch_misiones_brouter_segments.py`: obtiene desde el índice oficial de BRouter los segmentos `W60_S30.rd5` y `W55_S30.rd5`, exige fecha de publicación coincidente, contrasta los tamaños anunciados, calcula SHA-256 y crea el paquete de región `misiones-frontera`. El workflow `RastroX BRouter Misiones regional pack` publica el ZIP como artefacto de CI y, en las ejecuciones de la rama `feature/local-fit-parser`, lo versiona en `data/offline/brouter/rastrox-brouter-misiones.zip`, junto con el manifiesto y el SHA-256. Así el paquete no depende de la retención temporal de Actions. La fecha del manifiesto se obtiene del índice en cada ejecución; los segmentos oficiales son semanales. El paquete de datos no se incrusta en el APK: se importa desde **Mapas sin conexión** para no aumentar el tamaño de instalación de todos los usuarios.

## Qué falta antes de habilitar navegación regional en campo

1. Importar el ZIP versionado desde `data/offline/brouter/` en Android y probar rutas reproducibles entre Oberá, San Ignacio, El Soberbio, Iguazú y accesos brasileños; el índice oficial confirma los dos tiles, pero todavía falta validar la cobertura efectiva de cada camino.
2. Añadir puntos intermedios, inversión de ruta y edición de la geometría antes de guardarla.
3. Contrastar rutas calculadas con accesos legales, cierres y pruebas de campo; BRouter no conoce necesariamente el estado actual del camino.
4. Validar en dispositivos Android reales y modo avión, con paquetes instalados y sin solicitudes de red.

Mientras no exista al menos un `.rd5` instalado, `getStatus()` devuelve `ready=false` y `calculateRoute()` rechaza la operación con un motivo explícito. El APK no consulta Internet ni presenta un resultado ficticio.

## Seguridad y límites

El motor devuelve una ruta según datos OSM, perfiles y segmentos instalados. No garantiza estado actual, permiso de paso, apertura de portones, transitabilidad física ni seguridad. No se usa para certificar navegación acuática ni reemplaza cartas náuticas oficiales.

El archivo de licencia MIT original de BRouter se conserva en `upstream/brouter/LICENSE` y en los recursos legales de RastroX.
