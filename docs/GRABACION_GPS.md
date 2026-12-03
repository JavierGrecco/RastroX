# Grabación GPS de salidas

## Uso

1. Abrir un mapa offline.
2. Conceder permiso de ubicación precisa.
3. Tocar "Iniciar grabación GPS" y asignar un nombre.
4. Android muestra una notificación persistente mientras RastroX registra la salida.
5. Se puede pausar, reanudar o finalizar desde el mapa o desde la notificación.
6. Al finalizar, el GPX aparece en "Mis recorridos" al volver a la biblioteca.

## Funcionamiento

- Servicio foreground de Android de tipo location.
- Proveedor GPS_PROVIDER; no usa ubicación por red.
- El servicio puede seguir recibiendo posiciones con la pantalla apagada.
- Se filtran posiciones con precisión reportada peor que 60 metros.
- Se evita guardar puntos casi idénticos; se conserva al menos un punto cada cinco segundos.
- Cada pausa y reanudación crea un segmento GPX distinto.
- Los puntos se añaden al archivo GPX local conforme llegan; no se almacena toda la traza en memoria.
- Si Android recrea el servicio sticky, intenta recuperar la sesión en curso.

## Permisos y privacidad

- ACCESS_FINE_LOCATION y ACCESS_COARSE_LOCATION.
- FOREGROUND_SERVICE y FOREGROUND_SERVICE_LOCATION.
- POST_NOTIFICATIONS en Android 13 o superior para mostrar la notificación normal del sistema.
- No se solicita ACCESS_BACKGROUND_LOCATION: el servicio se inicia desde la pantalla visible del mapa después de conceder el permiso de ubicación.

## Límites

- La grabación depende de disponibilidad y calidad GNSS, permisos, batería y las políticas del fabricante.
- Todavía no hay grabación de frecuencia cardíaca, cadencia, sensores externos ni altimetría barométrica.
- No hay aviso por voz/vibración de desvío en esta fase.
- Las sesiones deben probarse en teléfonos reales antes de confiar en ellas en una salida remota.


## Lectura de métricas durante la salida

Mientras la grabación GPS está activa, el panel global de RastroX muestra la distancia recorrida como dato principal y debajo el ritmo actual/promedio para caminata o la velocidad actual/promedio para bicicleta, kayak y conducción, junto al tiempo en movimiento. Las unidades corresponden a cada actividad: min/km, km/h o nudos. Al pausar, la velocidad actual se presenta como no disponible; el promedio y el tiempo acumulado se conservan.

El panel es un resumen en vivo, no un registro de sensores avanzados: no muestra frecuencia cardíaca, cadencia ni altimetría barométrica.


## Resumen después de guardar una salida

Cuando la grabadora termina de guardar correctamente un recorrido con puntos válidos, RastroX muestra una tarjeta de confirmación con la distancia total y un acceso directo a la ficha recién creada en **Mis recorridos**. También presenta la duración total desde el inicio hasta el cierre (incluidas las pausas), el tiempo en movimiento estimado y la velocidad media estimada en km/h.

El tiempo en movimiento se estima sumando intervalos entre puntos consecutivos del mismo segmento que superan un umbral mínimo de movimiento y no contienen huecos GPS largos ni velocidades implausibles. No equivale a una medición de reloj deportivo ni utiliza frecuencia cardíaca, cadencia o sensores externos. Si no se guarda un recorrido válido, no se muestra una tarjeta de salida guardada. Iniciar una nueva grabación descarta el resumen anterior.


## Controles desde el panel global

Si la grabación GPX está activa y el panel de navegación en vivo está visible, **Pausar salida / Reanudar salida** controla en conjunto la grabadora y su guía asociada. **Detener guía** solo apaga la guía por voz/navegación y deja la grabación GPX activa. Para cerrar y guardar el archivo se utiliza **Finalizar y guardar**, que requiere confirmación antes de cerrar el track.

El panel diferencia visualmente grabación GPX activa, grabación pausada y seguimiento GPS sin grabación. Iniciar únicamente **Navegación GPS / Actividad** desde la herramienta del mapa no genera un GPX; la interfaz lo informa para evitar confundir seguimiento con grabación.

El comando **Detener** del menú general del recorrido y el botón de parada del mapa utilizan el mismo diálogo de confirmación. Cancelar cierra el diálogo y mantiene activa la grabación; solo confirmar inicia el guardado y finaliza la sesión.
