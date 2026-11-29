# RastroX

Aplicación Android personal en desarrollo para gestionar recorridos, destinos, waypoints y actividades de trekking, trail running, MTB, ciclismo, caminatas y viajes. El objetivo es un diseño **offline-first y local-first**, sin requerir una cuenta RastroX ni un servidor propio.

## Estado real del repositorio

Este repositorio se está inicializando por etapas. En la rama `feature/offline-track-guidance` está incorporado el primer módulo Kotlin de orientación sobre tracks GPX, sus pruebas unitarias y su documentación.

**La aplicación Android completa, su configuración Gradle y la biblioteca local todavía deben incorporarse al repositorio.** Los prototipos anteriores que existan fuera de GitHub no se consideran parte de este repositorio hasta que sus archivos sean añadidos y verificados aquí.

## Primer módulo: seguimiento offline de tracks

Ruta: `app/src/main/java/com/rastrox/app/navigation/TrackGuidanceEngine.kt`

El módulo evalúa una posición GPS contra una geometría de track:
- Distancia lateral al recorrido.
- Progreso y distancia restante.
- Segmento más cercano y siguiente punto.
- Rumbo aproximado hacia el siguiente punto.
- Indicador de desviación configurable (35 m por defecto).

No calcula una ruta nueva ni determina si un sendero es transitable. Los segmentos separados deben evaluarse por separado; nunca se deben unir gaps de un GPX.

Pruebas: `app/src/test/java/com/rastrox/app/navigation/TrackGuidanceEngineTest.kt`.

## Dirección técnica

- Biblioteca de datos propia, local y exportable.
- Importación/exportación GPX, TCX, KML/KMZ y GeoJSON.
- Mapas vectoriales offline y motor de ruteo como módulos reemplazables.
- Navegación guiada sobre track separada del cálculo de rutas A→B.
- Grabación GPS en segundo plano con controles de batería y permisos.
- Integración opcional con Wear OS y Android Auto.
- Respaldo portable elegido por el usuario; sin backend obligatorio.

## Próximos pasos

1. Incorporar el proyecto Android base y el wrapper Gradle al repositorio.
2. Configurar CI para compilar y ejecutar pruebas unitarias.
3. Integrar mapas offline y mostrar tracks importados.
4. Conectar el motor de seguimiento con los fixes de ubicación Android.
5. Añadir grabación de actividad y alertas de desvío con histéresis.
6. Evaluar integraciones externas y revisar licencias antes de reutilizar código.

## Seguridad

RastroX no es un dispositivo de seguridad certificado. La precisión GNSS, mapas y alertas deben validarse en condiciones reales antes de confiar en ellos durante una salida. Llevar un medio de orientación de respaldo. Un sendero dibujado en un mapa no garantiza que sea transitable o seguro.

## Licencias

El código original se distribuirá bajo MIT salvo que un archivo indique otra cosa. Dependencias, motores, estilos y datos cartográficos conservan sus licencias y atribuciones propias. No se incorporará código externo sin revisar sus condiciones.
