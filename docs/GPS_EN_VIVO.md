# Ubicación GPS en el visor offline

## Qué hace esta fase

La pantalla de mapa puede solicitar permisos de ubicación en primer plano y consultar el proveedor GPS de Android (GPS_PROVIDER) usando LocationManager.

- No utiliza ubicación por red.
- No requiere permiso de internet.
- Dibuja un marcador sobre la posición GPS y un círculo de precisión aproximada.
- Muestra latitud, longitud y precisión informada por Android.
- Puede centrar el mapa automáticamente mientras el seguimiento está activado.
- Permite desactivar el centrado automático sin dejar de actualizar el marcador.
- Detiene las actualizaciones al salir de la pantalla de mapa (onPause) y las reactiva al volver (onResume).

## Uso

1. Abrir un mapa offline.
2. Tocar "Activar GPS".
3. Conceder el permiso de ubicación cuando Android lo solicite.
4. Asegurarse de que el servicio de ubicación del teléfono esté activado.
5. Esperar a recibir una posición satelital.

La primera localización puede demorar, especialmente sin datos de asistencia GNSS. En interiores, bajo cobertura densa o en valles profundos, el receptor puede no obtener una posición fiable.

## Permisos

- ACCESS_FINE_LOCATION
- ACCESS_COARSE_LOCATION

No se solicita ACCESS_BACKGROUND_LOCATION. La ubicación se utiliza mientras la pantalla del mapa está visible.

## Lo que todavía falta

- Integrado: servicio foreground para grabar actividad con pantalla apagada.
- Pausar, reanudar y finalizar una grabación.
- Filtrar posiciones por precisión, velocidad y saltos GPS.
- Calcular y registrar distancias, desnivel y tiempos a partir de la traza grabada.
- Aplicar histéresis a las alertas de desvío e integrar el TrackGuidanceEngine.
- Reproducir alertas por voz o vibración.
- Dibujar waypoints y el recorrido actual de la grabación.
- Probar el consumo de batería y la estabilidad en dispositivos reales.

Esta fase es una posición en vivo sobre el mapa; todavía no es una función de grabación deportiva continua ni de navegación turn-by-turn.

## Seguridad

La posición GPS no garantiza que el sendero sea transitable ni que la ubicación esté libre de error. Las alertas y estimaciones deben probarse al aire libre en varios dispositivos. No depender exclusivamente de la aplicación en zonas remotas.

## Destinos guardados

Las ubicaciones guardadas en SQLite se pueden abrir como objetivo en el mapa. En esta fase se añade un marcador en sus coordenadas; todavía no se calcula una ruta A→B hacia ellas.

La grabación GPX se inicia desde el mapa y mantiene una notificación persistente. Ver [docs/GRABACION_GPS.md](GRABACION_GPS.md).
