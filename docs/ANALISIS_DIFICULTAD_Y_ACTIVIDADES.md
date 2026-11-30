# Análisis de dificultad por actividad y destinos de pesca

## Qué existe ya en Trailence

Trailence calcula y conserva datos de geometría que sirven como base: distancia total y por segmento, ascenso y descenso acumulados, cotas mínima y máxima, elevación de cada punto, diferencias entre puntos, perfil altimétrico y estadísticas OSM de superficie/caminos cuando hay datos disponibles.

RastroX reutiliza esos datos del modelo Track; no necesita duplicar un segundo cálculo geométrico para empezar.

## Primera evaluación incorporada

El panel aparece en el detalle de un recorrido que tenga actividad asignada.

- Caminata, trekking, running y trail running: combina distancia, ascenso/descenso por kilómetro y pendientes sostenidas.
- Bicicleta de ruta y gravel: usa umbrales diferentes de MTB.
- MTB: pondera más pendiente y desnivel.
- Si falta elevación, marca la evaluación como parcial y explica que se apoya principalmente en distancia.

La pendiente sostenida se calcula sobre ventanas móviles cercanas a 30 metros para no convertir una variación aislada de un solo punto GPS en una falsa pendiente máxima.

La salida usa cuatro niveles: fácil, moderado, difícil y muy difícil. Los umbrales actuales son una primera calibración del producto, no una norma deportiva universal. Se deben validar con recorridos reales de Misiones y datos de usuarios.

## Qué no se debe inferir solo del desnivel

La app incorpora los tipos de actividad motociclismo, conducción, 4x4, kayak y pesca, pero esos tipos no reciben todavía una nota automática:

| Actividad | Datos que hacen falta para evaluar bien |
|---|---|
| Moto / auto | tipo de vía, superficie, acceso permitido, estado, pendientes y restricciones |
| 4x4 | surface, tracktype, smoothness, incline, barro/arena/piedra, vados, barreras y estacionalidad |
| Kayak / canoa | tipo de cauce, caudal, velocidad de corriente, rápidos, desnivel del río, obstáculos, portajes y presas |
| Embarcación | profundidad, calado, ancho navegable, puentes, balizamiento, corrientes y restricciones |
| Pesca | el desnivel del track no es dificultad; interesan acceso, orilla, corriente, especie, temporada y reglas locales |
| Vía ferrata / escalada / nieve | grado técnico, exposición, nieve, equipo, condiciones y avisos |

Cuando faltan datos, RastroX muestra “sin evaluar” con el motivo. Es más fiable que asignar una dificultad inventada.

## Próxima evolución del motor

1. Aprovechar estadísticas OSM de superficie y camino del upstream para moto, auto y 4x4.
2. Crear perfiles por vehículo: 4x4 preparado, SUV, moto trail y automóvil común; no asumir que un camino legal es transitable para todos.
3. Incorporar DEM Copernicus para reconstruir perfiles cuando el GPX no trae elevación. El proceso será local y el resultado indicará fuente y resolución.
4. Añadir datos de cauces y, si hay fuente fiable, profundidad/caudal para kayak y navegación. No se debe convertir un mapa topográfico en una carta náutica.
5. Calibrar los umbrales con rutas de prueba y mostrar siempre qué variables intervinieron.

## Lugares guardados y pesca

La libreta de destinos permite clasificar un punto como lugar general, salto o cascada, punto de pesca, acceso para embarcación, inicio de sendero, mirador, campamento o fuente de agua.

En un punto de pesca se guardan, además de coordenadas y nombre, especies, carnada/señuelo y observaciones sobre agua, clima y pique. Se conserva en almacenamiento local y GeoJSON, y los archivos antiguos sin categoría se importan como lugar general.

**Historial de visitas ya incorporado:** cada salida puede registrar fecha/hora, especie, carnada o señuelo, nivel del agua, condiciones, cantidad de capturas, tamaño de la mayor captura y notas. Los registros se incluyen en GeoJSON y se validan al importar; la cantidad de visitas por lugar está limitada para evitar archivos abusivos. Todavía no se consultan datos meteorológicos o hidrológicos externos, ni se infieren niveles del río.

La siguiente evolución útil será añadir filtros y comparativas entre visitas (por especie, señuelo, nivel del río y temporada), sin convertir la libreta en una red social ni enviar datos a un servidor.

**Privacidad:** los puntos de pesca pueden ser sensibles. La exportación/compartición debe ser explícita y advertir que el GeoJSON incluye coordenadas exactas.
