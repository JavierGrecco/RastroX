# Navegación GPS en vivo y voz (español latinoamericano)

## Alcance de la integración

RastroX utiliza un único servicio nativo Android en primer plano para mantener el GPS y la guía de voz cuando el usuario cambia de pantalla o apaga el display. La geometría de la ruta y sus cálculos se mantienen en el dispositivo; seguir una ruta ya guardada no hace llamadas de red.

Los puntos de entrada conectados son:

- Actividades GPS: al iniciar una grabación se inicia el acompañamiento por voz. Una actividad libre anuncia el inicio y los hitos de distancia; si sigue un track importado o guardado, utiliza sus segmentos para avisos de giro y desvío.
- Mis recorridos: la ficha del track ofrece Navegar con GPS y voz sin obligar a crear una grabación nueva. Funciona con trazas importadas GPX/TCX/FIT que tengan geometría válida.
- Planificador de viajes: la ruta principal o el desvío seleccionado puede iniciarse como navegación en vivo.
- Mis lugares y catálogo geolocalizado: puede solicitar una ruta desde la posición GPS actual al destino mediante BRouter local, siempre que haya una región .rd5 que cubra ambos extremos y un perfil compatible instalado.
- Herramientas de mapa: mientras una sesión está activa, el control común Navegación GPS permite pausar, reanudar, repetir la indicación, abrir ajustes de voz o finalizarla desde los mapas.

## Idioma e instrucciones habladas

El idioma de la síntesis de voz está fijado en es-419 (español latinoamericano). Android selecciona una voz española offline instalada y prioriza variantes latinoamericanas, como es-419, México, Estados Unidos, Argentina, Colombia, Chile, Perú y Uruguay. Se excluyen voces de español de España y voces que requieren conexión de red.

La voz es un recurso del teléfono y no se distribuye dentro del APK. Para recibir avisos sin Internet, el dispositivo debe tener instalada una voz offline compatible en el motor Texto a voz de Android. Si no está instalada, el GPS y los cálculos siguen activos, la app muestra el aviso correspondiente y ofrece abrir los ajustes de voz. RastroX no promete voz offline cuando el sistema no dispone de ella.

La interfaz de la aplicación pasa a usar Español (Latinoamérica) como idioma inicial; las variantes es-419 y es-* se resuelven a las traducciones españolas incluidas.

## Características de guía

- Posición GPS en segundo plano mediante un servicio Android en primer plano con notificación persistente.
- Seguimiento de segmentos independientes; no conecta pausas o gaps entre segmentos GPX.
- Distancia lateral al track, progreso y distancia restante aproximada.
- Detección de desvío con histéresis: entrada después de varias posiciones a más de 45 m y regreso al considerar posiciones dentro de 25 m.
- Avisos geométricos de giro a izquierda, derecha o giro en U, con preaviso y anuncio cercano al punto de giro.
- Aviso al llegar al final del trazado.
- En actividad libre, avisos de distancia cada kilómetro.
- Pausar, reanudar, repetir la última indicación y finalizar desde el control común del mapa.

## Qué funciona sin Internet

Seguir un GPX/TCX/FIT o una ruta de viaje ya calculada no necesita Internet: Android entrega la posición GNSS y el servicio calcula progreso y alertas localmente. Navegar a un destino guardado también puede ser offline si BRouter, un perfil y los segmentos regionales .rd5 cubren tanto el punto GPS actual como el destino. Los mapas base offline son un paquete independiente.

La búsqueda inicial de lugares, geocodificación, cálculo de rutas con proveedores online y descarga de mapas o archivos puede requerir conexión. Calcular una ruta nueva con BRouter no necesita red, pero sí datos regionales .rd5 instalados y una región que cubra todo el trayecto.

## Límites y validación de campo

Los giros se infieren de cambios de rumbo en la geometría importada o calculada. No se dispone aún de nombres de calles, carriles, semáforos ni instrucciones semánticas comparables a un navegador vehicular. La alerta de desvío indica volver a la traza, pero no recalcula automáticamente una alternativa. Una actividad libre sin ruta previa anuncia distancia y no puede dar instrucciones de giro hacia un destino.

Los perfiles BRouter actualmente integrados son trekking, fastbike, gravel y MTB; no equivalen a un perfil de navegación automotriz. Para un viaje en auto, RastroX puede guiar una ruta de carretera ya seleccionada en el planificador, pero el ruteo offline BRouter de destino no debe presentarse como un navegador de automóvil.

Android exige permiso de ubicación precisa y muestra una notificación persistente para el servicio GPS. La duración real depende del receptor, permisos, configuración de batería, voz TTS y fabricante. El código tiene pruebas unitarias geométricas; todavía hacen falta pruebas físicas de GPS, voz offline, pantalla apagada, batería y modo avión en distintos dispositivos antes de considerar la experiencia validada en campo.

El trazado importado no garantiza que un camino siga abierto, sea transitable o seguro. Respetá señalización, cierres, accesos privados y condiciones del terreno.