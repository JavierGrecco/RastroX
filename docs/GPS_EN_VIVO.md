# GPS en vivo en RastroX

Esta documentación reemplaza el alcance inicial del prototipo GPS. La integración que forma parte de la aplicación Android principal está documentada en [NAVEGACION_GPS_VOZ.md](NAVEGACION_GPS_VOZ.md).

## Comportamiento actual de la aplicación

- El GPS de una actividad se mantiene mediante un servicio Android en primer plano con notificación persistente.
- El servicio común de navegación puede seguir una ruta ya calculada o importada aunque la pantalla se apague o el usuario cambie de módulo.
- Las grabaciones GPS libres emiten anuncios de distancia; las grabaciones que siguen un track y las rutas seleccionadas en el planificador ofrecen avisos geométricos de giro, desvío y llegada.
- Las fichas de Mis recorridos pueden iniciar navegación sobre su geometría.
- Mis lugares y los atractivos del catálogo con coordenadas pueden solicitar una ruta local desde la posición GPS actual. Esto necesita cobertura regional BRouter instalada y perfil compatible.
- La navegación de geometrías y el cálculo BRouter con segmentos regionales instalados no requieren Internet.
- Todas las nuevas instrucciones habladas usan es-419. La voz offline depende de que Android tenga instalada una voz latinoamericana que no requiera red.

## Inicio de una actividad

1. Abrí Actividad y deporte y empezá una grabación GPS.
2. Concedé el permiso de ubicación precisa y activá el GPS del teléfono.
3. La actividad se sigue grabando y el servicio común inicia los anuncios de voz en segundo plano.
4. Si la actividad sigue un recorrido existente, el servicio usa su geometría para los avisos de giro y desvío; si es libre, anuncia hitos de distancia.
5. Pausá o finalizá la actividad desde sus controles. La navegación asociada se pausa o finaliza junto con la grabación.

## Seguir una ruta

Desde una ficha de recorrido, el planificador de viajes o un destino con ruta offline, elegí la acción de navegación GPS y voz. Mientras exista una sesión activa, la herramienta común Navegación GPS de los mapas permite pausar, reanudar, repetir la última indicación, abrir ajustes de voz o finalizar.

## Permisos y dispositivo

- Se requiere ubicación precisa y GPS activo.
- Android mantiene una notificación persistente por el servicio de ubicación en primer plano.
- Para instrucciones habladas sin conexión debe instalarse una voz de español latinoamericano en Texto a voz de Android y marcarse como disponible offline.
- El rendimiento, la precisión y el consumo de batería dependen del teléfono, la configuración de ahorro de energía y las condiciones de recepción GNSS.

## Límites conocidos

Los giros se infieren de la geometría; no incluyen nombres de calles, carriles ni semántica vial. La detección de desvío no recalcula todavía una alternativa automáticamente. Una actividad sin ruta no puede dar giros hacia un objetivo. BRouter ofrece perfiles outdoor de trekking y bicicleta; no se debe usar su perfil trekking como sustituto de un navegador de automóvil. Si no existe cobertura `.rd5` para el origen y destino, el cálculo offline se rechaza sin recurrir a red.

Las pruebas unitarias del motor geométrico no sustituyen las pruebas de campo. Antes de depender de la función en zonas remotas hay que probar GPS, voz offline, pantalla apagada, modo avión, batería y rutas reales en dispositivos Android compatibles.

## Diferencia entre navegación y grabación GPX

La herramienta **Navegación GPS / Actividad** también puede iniciar un seguimiento de voz/GPS independiente. Ese seguimiento no crea por sí mismo un archivo GPX. El panel global indica expresamente cuándo no hay una grabación GPX activa.

Cuando sí existe una grabación GPX:
- **Pausar salida / Reanudar salida** pausa o reanuda la grabadora y su guía asociada.
- **Detener guía** detiene solamente las instrucciones y el seguimiento de navegación; la grabación GPX continúa y se puede finalizar desde sus controles.
- **Finalizar y guardar** pide confirmación, cierra la grabación y guarda el recorrido en Mis recorridos. Después aparece el resumen con acceso a la ficha guardada.

Cuando no hay una grabación GPX activa, pausar, reanudar o finalizar desde el panel solo afecta al seguimiento de navegación. No se crea un archivo de recorrido.
