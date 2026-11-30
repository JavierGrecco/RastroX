# Historial de cambios

## Importación FIT

- Se agrega importación local de actividades y cursos FIT desde archivos `.fit` y entradas FIT dentro de ZIP.
- Se integra el repositorio completo `jimmykane/fit-parser` como submódulo MIT fijado a `5c3f60d87b24ef2978daa888c8632b9f6ff5f9b8`; RastroX importa su fuente local sin paquete npm de FIT.
- Se preservan CRC, coordenadas, altitud, timestamps, métricas deportivas por punto, resúmenes de sesiones/vueltas, zonas y campos de desarrollador.
- Se aprovechan perfil, decoder, encoder, lector raw estricto, ejemplos, pruebas y documentación del proyecto completo.
- Se conservan vueltas como segmentos, waypoints de curso y FIT concatenados; se amplía el modelo local y round-trip GPX para métricas FIT.
- Los puntos de curso se trasladan como waypoints y los datos se convierten a GPX para reutilizar el importador existente.
- Cuando los registros pueden asociarse sin pérdida a las vueltas FIT, estas se conservan como segmentos independientes.
- Se agregan pruebas automatizadas y documentación de las métricas todavía no representadas por GPX.

## Adopción de base completa
- Se incorpora importación de paquetes de mapas offline XYZ/TMS desde ZIP con manifiesto, validación de coordenadas y escritura incremental en la caché local.
- Se agrega un generador local de paquetes de mapas que no necesita conexión.

- Se integra el repositorio completo Trailence v2.3.3 como submódulo Git reproducible en upstream/trailence-front/.
- Se fija el commit upstream y se agrega un sistema de parches versionados para personalizaciones RastroX.
- Se configura la identidad Android RastroX y el inicio automático en modo anónimo local cuando no hay sesión guardada.
- Se agregan scripts para inicializar, probar y compilar el proyecto completo.
- La CI pasa a construir la aplicación Android reutilizada, no el prototipo Kotlin aislado.
- Se omite el backend Trailence: las rutas del modo anónimo se mantienen localmente y no se sincronizan.
