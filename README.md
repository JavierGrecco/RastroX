# RastroX

Aplicación Android personal en desarrollo para gestionar recorridos, destinos, waypoints y actividades de trekking, trail running, MTB, ciclismo, caminatas y viajes. El objetivo es un diseño **offline-first y local-first**, sin requerir una cuenta RastroX ni un servidor propio.

## Estado del repositorio

La rama `feature/offline-track-guidance` incorpora:
- Estructura Android inicial con Gradle, manifiesto y Activity de arranque.
- Workflow de GitHub Actions para ejecutar pruebas unitarias y generar un APK debug.
- Motor Kotlin puro para seguir la geometría de un track GPS importado.
- Pruebas unitarias del cálculo de distancia lateral, progreso, distancia restante, rumbo y desvío.

La pantalla Android actual es solamente un punto de entrada mínimo. Todavía no están incorporados al repositorio la biblioteca SQLite, los importadores GPX/TCX/KML/KMZ/GeoJSON, el sistema de backups, los mapas offline ni la navegación GPS conectada a sensores. Esas funciones se irán incorporando y verificando aquí; no se consideran terminadas por existir en prototipos externos.

## Motor de seguimiento offline

Ruta: `app/src/main/java/com/rastrox/app/navigation/TrackGuidanceEngine.kt`

Evalúa una posición GPS contra una geometría de track y devuelve:
- Distancia lateral al recorrido.
- Progreso y distancia restante.
- Segmento más cercano y siguiente punto.
- Rumbo aproximado hacia el siguiente punto.
- Indicador de desvío configurable (35 m por defecto).

No calcula una ruta nueva ni determina si un sendero es transitable. Los segmentos separados deben evaluarse por separado; nunca se deben unir gaps de un GPX. El umbral es inicial y no constituye una garantía de seguridad.

Pruebas: `app/src/test/java/com/rastrox/app/navigation/TrackGuidanceEngineTest.kt`.

## Construcción

Requisitos: JDK 17, Gradle 8.9 y Android SDK Platform 35.

```bash
gradle testDebugUnitTest
gradle assembleDebug
```

GitHub Actions ejecuta ambos pasos en push y pull request.

## Dirección técnica

- Biblioteca de datos propia, local y exportable.
- Importación/exportación GPX, TCX, KML/KMZ y GeoJSON.
- Mapas vectoriales offline y motor de ruteo como módulos reemplazables.
- Navegación guiada sobre track separada del cálculo de rutas A→B.
- Grabación GPS en segundo plano con controles de batería y permisos.
- Integración opcional con Wear OS y Android Auto.
- Respaldo portable elegido por el usuario; sin backend obligatorio.

## Seguridad

RastroX no es un dispositivo de seguridad certificado. La precisión GNSS, mapas y alertas deben validarse en condiciones reales antes de confiar en ellos durante una salida. Llevar un medio de orientación de respaldo. Un sendero dibujado en un mapa no garantiza que sea transitable o seguro.

## Licencias

El código original se distribuirá bajo MIT salvo que un archivo indique otra cosa. Dependencias, motores, estilos y datos cartográficos conservan sus licencias y atribuciones propias. No se incorporará código externo sin revisar sus condiciones.
