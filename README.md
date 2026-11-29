# RastroX

Aplicación Android personal para importar, consultar y seguir recorridos GPS, guardar destinos y utilizar mapas vectoriales sin conexión.

## Principios del proyecto

- Offline-first: las funciones esenciales deben trabajar sin conexión.
- Local-first: recorridos y mapas se guardan en el dispositivo.
- Interoperable: usar formatos GPS abiertos y conservar los archivos originales.
- Sin backend obligatorio: la aplicación no necesita cuentas RastroX ni servidores propios.
- Modular: aprovechar proyectos open source respetando sus licencias.

## Estado actual de la rama de desarrollo

La rama feature/offline-track-guidance incluye:
- Proyecto Android Kotlin/Gradle.
- Importación de archivos GPX desde el selector Android y recepción de archivos compartidos.
- Parser GPX seguro: metadata, tracks, segmentos, rutas, waypoints, elevación y timestamps.
- Conservación de segmentos independientes; no se dibujan ni miden conexiones ficticias.
- Biblioteca local de recorridos, con archivos originales en almacenamiento privado.
- Importación de mapas vectoriales Mapsforge (.map), validación de cabecera y almacenamiento local.
- Visualizador offline con Mapsforge y superposición de tracks GPX.
- Posición GPS en vivo usando GPS_PROVIDER, marcador y círculo de precisión mientras el mapa está abierto.
- Grabación GPX en un servicio visible de Android, con pantalla apagada, notificación persistente, pausar/reanudar y finalización.
- Biblioteca de destinos en SQLite local, ingreso manual de coordenadas y recepción de ubicaciones compartidas con coordenadas explícitas.
- Motor Kotlin inicial para comparar una posición con un track.
- Pruebas unitarias para el importador GPX y el motor de seguimiento.
- GitHub Actions para pruebas unitarias y armado de APK debug.

## Funciones pendientes

- Servicio de grabación deportiva en segundo plano ya integrado; siguen pendientes la grabación de sensores adicionales y métricas avanzadas.
- Navegación con instrucciones y alertas de desvío.
- Sincronización y recuperación de destinos entre teléfonos; la lista actual se almacena localmente.
- Formatos TCX, KML/KMZ, FIT y GeoJSON en la biblioteca.
- Respaldo ZIP y restauración integrados para recorridos GPX y destinos; mapas descargados se vuelven a importar.
- Descarga y gestión de regiones de mapas y capas de elevación.
- Wear OS y Android Auto.

## Mapas offline

Se importan archivos Mapsforge .map descargados previamente. El visor no descarga teselas ni necesita red para representar el archivo local.

Motor: org.mapsforge:mapsforge-map-android:0.25.0. La versión se fija porque es la publicación disponible en Maven Central para el artefacto consultado; el repositorio upstream publica releases posteriores. Ver docs/MAPAS_OFFLINE.md.

Atribución visible: OpenStreetMap contributors. Los datos OSM se distribuyen bajo ODbL. Consultar la licencia y conservar la atribución indicada por el proveedor del archivo de mapa.

## Importar recorridos de Wikiloc y otras apps

Descargar o exportar el track desde Wikiloc, Garmin, Komoot u otra aplicación como GPX y luego abrir/compartir ese archivo con RastroX. La aplicación no extrae automáticamente catálogos privados de proveedores ni evita sus controles de acceso.

## Construcción

Requisitos: JDK 17, Gradle 8.9 y Android SDK Platform 35.

```bash
gradle testDebugUnitTest
gradle assembleDebug
```

## Seguridad y uso en campo

RastroX todavía es experimental. No es un dispositivo de seguridad certificado y sus mapas, posiciones y alertas deben verificarse en condiciones reales. Llevar medios de orientación de respaldo. Un camino dibujado en el mapa no garantiza que exista, esté abierto o sea transitable.

## Licencias

Consultar docs/LICENCIAS_Y_FUENTES.md y docs/MAPAS_OFFLINE.md. El código original y las dependencias se distribuyen bajo sus respectivas licencias. Los datos cartográficos tienen términos independientes.


Detalle de la ubicación GPS: consultar [docs/GPS_EN_VIVO.md](docs/GPS_EN_VIVO.md). La posición en vivo solo opera mientras está abierta la pantalla de mapa; la grabación en segundo plano todavía está pendiente.

La biblioteca de destinos usa SQLite local. Los enlaces geo: y enlaces compartidos con coordenadas explícitas se pueden guardar; los enlaces cortos de Google Maps que no incluyen coordenadas todavía no se resuelven.

El respaldo portable permite guardar la copia ZIP en cualquier proveedor de documentos de Android, incluido Google Drive cuando está instalado. Ver [docs/COPIAS_DE_SEGURIDAD.md](docs/COPIAS_DE_SEGURIDAD.md).
