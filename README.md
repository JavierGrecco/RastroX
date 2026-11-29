# RastroX

Aplicación Android personal para gestionar recorridos, destinos, waypoints y actividades de trekking, trail running, MTB, ciclismo, caminatas y viajes. El diseño es **offline-first y local-first**: la navegación y la biblioteca no dependen de una cuenta RastroX ni de un servidor propio.

## Alcance

- Biblioteca local de recorridos, favoritos, lugares y actividades.
- Importación/exportación interoperable mediante GPX, TCX, KML, KMZ y GeoJSON.
- Respaldo restaurable entre teléfonos sin backend propio.
- Integración modular prevista con mapas offline, motores de rutas, Wear OS y Android Auto.
- Herramientas de orientación y seguridad que puedan operar sin conexión.

RastroX no pretende reimplementar desde cero un navegador cartográfico maduro. Conserva su propio modelo de datos y experiencia, y evalúa integrar proyectos libres especializados.

## Estado del código: 0.3.2

### Implementado
- Aplicación Android con Kotlin y Jetpack Compose.
- Base local SQLite para rutas, puntos y lugares.
- Importación GPX, TCX, KML, KMZ y GeoJSON/JSON.
- Preservación de segmentos independientes de tracks.
- Cálculo de distancia y ascenso que respeta segmentos y huecos de elevación.
- Guardado manual de coordenadas, recepción de enlaces `geo:` y enlaces de mapas con coordenadas reconocibles.
- Captura puntual de posición GPS.
- Copia de seguridad ZIP y restauración con archivos originales.
- Exportación individual del archivo original, sin modificar sus bytes.
- Exportación normalizada GPX 1.1, manteniendo segmentos independientes.
- Pruebas unitarias iniciales y datos sintéticos de ejemplo.

### Pendiente
- Renderizado y descarga de mapas offline.
- Seguimiento GPS y navegación guiada sobre tracks.
- Grabación de actividad en segundo plano.
- Alertas de desvío y recálculo A→B.
- Respaldo automático opcional en Google Drive.
- Wear OS y Android Auto.
- Importación binaria FIT, tras seleccionar una implementación y revisar sus condiciones.

## Abrir y compilar

Requisitos:
- Android Studio actualizado.
- JDK 17.
- Android SDK Platform 36.
- Gradle Wrapper incluido en el repositorio.

1. Abrir la carpeta raíz en Android Studio.
2. Sincronizar Gradle.
3. Ejecutar la configuración `app` en un emulador o teléfono.
4. Desde consola: `./gradlew testDebugUnitTest` y `./gradlew assembleDebug`.

Configuración Android:
- Package: `com.rastrox.app`
- minSdk: 26 (Android 8.0)
- compileSdk / targetSdk: 36
- Kotlin: 2.4.21
- Android Gradle Plugin: 8.13.2
- Gradle: 8.13
- versionCode: 5
- versionName: 0.3.2

## Importar desde Wikiloc y otras aplicaciones

En Wikiloc, descargar el recorrido como GPX o TCX —preferentemente el archivo original— y abrirlo/compartirlo con RastroX. También se aceptan KML/KMZ y GeoJSON. La importación trabaja con archivos exportados por el usuario; no consulta recorridos privados ni extrae automáticamente el catálogo de Wikiloc.

## Recuperar datos al cambiar de teléfono

1. En RastroX, crear una copia de seguridad ZIP.
2. Guardarla en Google Drive, una computadora, una tarjeta SD u otro proveedor del selector de archivos.
3. En el teléfono nuevo, seleccionar restaurar desde ZIP.

No se necesita una cuenta RastroX. El respaldo automático con Drive API es una fase futura. Sin una copia externa, perder el teléfono puede implicar perder los datos locales.

## Estructura

- `app/`: aplicación Android.
- `app/src/main/java/com/rastrox/app/data/`: base local, importadores, exportadores, respaldo y métricas.
- `app/src/main/java/com/rastrox/app/location/`: interpretación de coordenadas y enlaces.
- `docs/`: arquitectura, decisiones, licencias, integraciones y hoja de ruta.
- `testdata/`: archivos sintéticos de prueba; no son rutas reales.
- `.github/workflows/`: integración continua Android.

## Seguridad

RastroX es una herramienta de orientación, no un dispositivo de seguridad certificado. Antes de utilizar navegación en campo deben validarse la precisión GPS, los mapas, la continuidad de grabación, el consumo de batería y la restauración. Llevar un medio de orientación de respaldo. Un sendero cartografiado no garantiza que sea transitable o seguro.

## Licencias

El código original de esta base está bajo MIT. Las dependencias, módulos reutilizados, estilos y datos cartográficos mantienen licencias y avisos propios. Revisar `docs/LICENCIAS_Y_FUENTES.md` antes de incorporar o distribuir componentes.
