# RastroX

Aplicación Android personal para gestionar recorridos, destinos, waypoints y actividades de trekking, trail running, MTB, ciclismo, caminatas y viajes.

El diseño es **offline-first y local-first**: las funciones esenciales no requieren una cuenta RastroX, internet ni un servidor propio.

## Estado del repositorio

La rama feature/offline-track-guidance incorpora:
- Estructura Android inicial con Kotlin y Gradle.
- Importación inicial de archivos GPX desde el selector de documentos o mediante compartir/abrir desde otra aplicación.
- Validador GPX con protección contra DTD y entidades externas y límite de tamaño de archivo.
- Lectura de tracks, segmentos separados, rutas, waypoints, elevación y marcas de tiempo.
- Conservación del archivo GPX original en almacenamiento privado de la aplicación.
- Biblioteca inicial local con listado y métricas de recorridos.
- Motor Kotlin para evaluar una posición GPS contra la geometría de un track.
- Pruebas unitarias del importador y del motor de seguimiento.
- Workflow de GitHub Actions para pruebas y armado de APK debug.

La pantalla actual permite importar y consultar el resumen de archivos GPX guardados. Todavía no incluye un mapa, base de datos relacional, grabación GPS en segundo plano, importación TCX/KML/KMZ/GeoJSON, respaldo Google Drive ni navegación conectada a sensores.

## Importación GPX

Ubicación del código: app/src/main/java/com/rastrox/app/importer/GpxImporter.kt

- Reconoce GPX con o sin namespace.
- Lee tracks y mantiene cada trkseg independiente.
- Lee rutas (rte), waypoints (wpt), elevación y hora.
- Calcula distancia sin sumar gaps entre segmentos.
- Rechaza XML con DTD/entidades externas y archivos mayores a 25 MiB.

Los archivos originales se guardan en el almacenamiento privado de la app, en files/routes/. No se necesita permiso general de almacenamiento ni permiso de internet para importar desde el selector de documentos.

## Construcción

Requisitos: JDK 17, Gradle 8.9 y Android SDK Platform 35.

Comandos:
- gradle testDebugUnitTest
- gradle assembleDebug

GitHub Actions ejecuta ambos pasos en push y pull request.

## Dirección técnica

- Biblioteca personal local y exportable.
- Importación/exportación GPX, TCX, KML/KMZ y GeoJSON.
- Mapas vectoriales offline con fuentes y licencias adecuadas.
- Navegación guiada sobre un track separada del cálculo de rutas A→B.
- Grabación GPS en segundo plano con controles de batería y permisos.
- Integración opcional con Wear OS y Android Auto.
- Respaldo portable elegido por el usuario; sin backend obligatorio.

## Seguridad

RastroX no es un dispositivo de seguridad certificado. La precisión GNSS, mapas y alertas deben validarse en condiciones reales antes de confiar en ellos durante una salida. Llevar un medio de orientación de respaldo. Un sendero dibujado en un mapa no garantiza que sea transitable o seguro.

## Licencias

El código original se distribuye bajo MIT salvo que un archivo indique otra cosa. Dependencias, motores, estilos y datos cartográficos conservan sus licencias y atribuciones propias. No se incorporará código externo sin revisar sus condiciones.
