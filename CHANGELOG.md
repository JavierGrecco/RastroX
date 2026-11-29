# Historial de cambios

## Arquitectura: adopción del upstream Trailence

- Se agrega el proyecto completo `trailence-front` como submódulo, fijado al commit `ca67c521de2914621f392951598c6a471ecf99e3` (versión upstream 2.3.3).
- Se adopta Trailence como base funcional para no reimplementar grabación GPS, seguimiento de rutas, mapas offline, GPX, waypoints, estadísticas, fotos y biblioteca de tracks.
- Se define el prototipo Kotlin de la raíz como material de investigación, no como implementación paralela del producto.
- Se omite el backend Trailence para mantener el objetivo de uso personal sin servidores propios.
