# Historial de cambios

## Importación FIT

- Se agrega importación local de actividades y cursos FIT desde archivos `.fit` y entradas FIT dentro de ZIP.
- Se valida cabecera, estructura y CRC mediante `fit-file-parser@6.2.10` (MIT), conservando coordenadas, altitud y timestamps disponibles.
- Los puntos de curso se trasladan como waypoints y los datos se convierten a GPX para reutilizar el importador existente.
- Cuando los registros pueden asociarse sin pérdida a las vueltas FIT, estas se conservan como segmentos independientes.
- Se agregan pruebas automatizadas y documentación de las métricas todavía no representadas por GPX.

## Adopción de base completa

- Se integra el repositorio completo Trailence v2.3.3 como submódulo Git reproducible en upstream/trailence-front/.
- Se fija el commit upstream y se agrega un sistema de parches versionados para personalizaciones RastroX.
- Se configura la identidad Android RastroX y el inicio automático en modo anónimo local cuando no hay sesión guardada.
- Se agregan scripts para inicializar, probar y compilar el proyecto completo.
- La CI pasa a construir la aplicación Android reutilizada, no el prototipo Kotlin aislado.
- Se omite el backend Trailence: las rutas del modo anónimo se mantienen localmente y no se sincronizan.
