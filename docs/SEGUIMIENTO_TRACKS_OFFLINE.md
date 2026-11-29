# Seguimiento de tracks offline

El módulo `navigation/TrackGuidanceEngine` evalúa una posición GPS contra la geometría de un track importado. No calcula caminos nuevos ni valida la transitabilidad del terreno.

## Comportamiento
- Busca el segmento más cercano y proyecta la ubicación sobre él.
- Calcula distancia lateral al track, progreso y distancia restante.
- Devuelve el siguiente punto y un rumbo aproximado.
- Marca desviación cuando la distancia supera 35 m por defecto.
- Devuelve `null` para tracks con menos de dos puntos o geometría degenerada.

## Integración pendiente con Android
1. Obtener fixes mediante Fused Location Provider o LocationManager.
2. Rechazar/atenuar fixes con precisión horizontal deficiente.
3. Aplicar histéresis (p. ej. entrar fuera de ruta a 45 m y salir a 25 m) para evitar alertas intermitentes.
4. Evaluar cada segmento GPX por separado; no conectar gaps.
5. Respetar pausas, permisos, foreground service y límites de batería.
6. Validar con recorridos reales y comparar el resultado con OsmAnd antes de usar en campo.

El umbral de 35 m es un valor inicial configurable, no una garantía de seguridad. En senderos angostos la precisión GNSS puede ser peor que ese valor.
