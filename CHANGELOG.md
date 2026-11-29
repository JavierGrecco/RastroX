# Historial de cambios

## Adopción de base completa

- Se integra el repositorio completo Trailence v2.3.3 como submódulo Git reproducible en upstream/trailence-front/.
- Se fija el commit upstream y se agrega un sistema de parches versionados para personalizaciones RastroX.
- Se configura la identidad Android RastroX y el inicio automático en modo anónimo local cuando no hay sesión guardada.
- Se agregan scripts para inicializar, probar y compilar el proyecto completo.
- La CI pasa a construir la aplicación Android reutilizada, no el prototipo Kotlin aislado.
- Se omite el backend Trailence: las rutas del modo anónimo se mantienen localmente y no se sincronizan.
