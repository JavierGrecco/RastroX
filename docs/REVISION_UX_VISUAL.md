# Revisión visual, temas y facilidad de uso — RastroX

## Estado del selector de tema

Antes de esta revisión, Ajustes ofrecía **Claro**, **Oscuro** y **Sistema**. El tercer modo seguía el tema del teléfono; no era una apariencia intermedia.

La interfaz ahora conserva esas tres opciones y agrega un cuarto modo real: **Intermedio**. Es una paleta cálida, de bajo brillo y con superficies ligeramente diferenciadas. La preferencia se guarda con el resto de preferencias locales. El modo Sistema escucha los cambios del esquema del dispositivo mientras RastroX está abierto; Intermedio permanece seleccionado independientemente del sistema.

Los puntos de entrada visibles también se unifican bajo la marca RastroX: título de ventana, pantalla de inicio, nombre de instalación, cabecera y pie del menú, y enlaces de identidad del home. Los nombres internos del upstream se conservan donde forman parte de los paquetes, servicios o namespaces.

## Criterios visuales comunes

Las vistas Ionic heredan los colores semánticos del tema: fondo, texto, superficies, controles primarios, estados de éxito/advertencia/error y separadores. La nueva hoja RastroX añade tokens de foreground, fondo/superficie, texto secundario y foco para mantener consistentes los componentes propios.

El panel de navegación en vivo, la barra de estado GPS y sus controles dejaron de usar una tarjeta azul fija y un aviso naranja semitransparente. Ahora toman colores de los tokens activos. Se agregaron estados de foco visibles, etiquetas accesibles para progreso/estado y controles táctiles de al menos 48 px en el menú y panel GPS, pendientes de confirmar en dp físicos sobre los dispositivos objetivo. Se respeta `prefers-reduced-motion` y el modo de colores forzados.

El mapa conserva controles visuales propios sobre la cartografía: los botones del mapa se mantienen con contraste respecto de las teselas, independientemente del tema de la interfaz. El modo de mapa oscuro sigue siendo un ajuste separado del tema de la aplicación.

## Comprobación automatizada de contraste

`scripts/tests/test_rastrox_theme_contrast.py` mide ratios WCAG con la luminancia relativa sRGB para cada tema, incluyendo tanto texto como colores semánticos Ionic. El mínimo de las parejas declaradas comprobadas es **6,45:1 en Claro**, **5,14:1 en Intermedio** y **5,95:1 en Oscuro**; todas superan el umbral AA de 4,5:1 para texto normal. Verifica texto principal/secundario, superficies, acciones primarias, estados de éxito/advertencia/error, texto medio y anillo de foco. También comprueba que el modo Sistema reaccione a cambios de apariencia y que los controles del panel de navegación usen los tokens activos.

La CI ejecuta esta prueba junto con el resto de pruebas Python del repositorio. Es una comprobación de los colores declarados; no sustituye revisar cada combinación real de componentes, estados deshabilitados, imágenes, mapas o contenido aportado por el usuario.

## Navegabilidad y facilidad de uso

El menú principal dispone de accesos a Mis lugares, Viajes, Mis colecciones y Ajustes RastroX, además del inicio directo de actividad. Los cuatro accesos nuevos tienen operación por toque y por teclado.

La arquitectura actual sigue organizada por tareas: **Actividad**, **Explorar**, **Viajes** y **Mi biblioteca**; las herramientas técnicas se muestran dentro del contexto donde se necesitan. El menú de perfil conserva Ajustes y privacidad. Se evita convertir BRouter, GPX, IA y formatos de archivo en destinos principales para el usuario común.

La prueba de interfaz debe recorrer, como mínimo, inicio, actividad/registro, ficha y edición de recorrido, importación FIT/GPX, mapa y herramientas offline, exploración de destinos, planificador de viajes, biblioteca, ajustes, preferencias y navegación GPS en vivo. Deben comprobarse estados vacíos, error, carga, selección, diálogo, teclado, orientación horizontal, tamaño de texto ampliado y objetivos táctiles.

## Verificación pendiente en equipo real

La inspección visual final debe hacerse al menos en:
- teléfono Android compacto (ancho lógico cercano a 360 dp);
- teléfono Android grande;
- modo horizontal durante una actividad o navegación;
- brillo bajo y alto;
- tema Claro, Intermedio, Oscuro y Sistema;
- texto ampliado y objetivos táctiles grandes.

Comprobar especialmente que no haya textos truncados, etiquetas ocultas, controles debajo del panel de navegación, botones pequeños, fondos que desaparecen sobre la cartografía, diálogos con texto ilegible ni pantallas que mezclen colores de temas.

**No se declara aprobada la inspección visual de todas las pantallas hasta completar este recorrido en los dispositivos objetivo.** La CI valida los tokens, el contraste de las parejas declaradas y que la app compile; el comportamiento de cada pantalla, dispositivo y modo de mapa requiere esta revisión manual.


## Actualización de experiencia visual — 3 de diciembre de 2026

La revisión visual agregó una primera capa de coherencia entre Ajustes, mapa, planificador y navegación GPS:

- El selector de apariencia está también visible desde Ajustes de RastroX y utiliza la misma preferencia global de Trailence; no crea una segunda configuración. Incluye Claro, Intermedio, Oscuro y Sistema.
- Las tres paletas existentes se mantienen y ganan tokens compartidos de borde y superficie elevada. La cartografía conserva su modo claro/oscuro independiente del tema de la aplicación.
- Los controles verticales del mapa ganan objetivos táctiles de 48 px, superficies con borde y sombra suaves; los controles Leaflet y las fichas de capas adoptan los tokens del tema.
- El selector de transporte del Planificador pasa a cuatro tarjetas descriptivas seleccionables: Auto, Bicicleta, A pie y Kayak.
- Los menús para iniciar actividad y controlar la navegación pasan a hojas de acciones con iconos y jerarquía visual; el panel GPS flotante mejora separación, lectura y botones de 48 px.
- Se amplían las verificaciones estáticas para que el selector use PreferencesService, que los cuatro perfiles sigan disponibles y que las superficies del mapa respeten los tokens de tema.

Esta actualización no certifica que todas las pantallas hayan quedado visualmente aprobadas. No se ejecutaron las pruebas ni se generó APK en este cambio. Queda pendiente revisar manualmente mapas, pantallas completas y controles con texto ampliado, orientación horizontal y los cuatro modos de apariencia en teléfonos Android reales.


## Segunda pasada visual: biblioteca de lugares y alternativas — 3 de diciembre de 2026

- **Mis lugares** y el catálogo turístico dejaron de usar filas densas con muchos iconos. Ahora se muestran como tarjetas con nombre, tipo, ubicación y atributos esenciales, seguidas por acciones principales con texto.
- Navegar y mostrar en el mapa permanecen a la vista. Editar, eliminar, registrar visita y consultar servicios externos quedan dentro de una zona secundaria explícita; no se eliminó ninguna de esas acciones.
- En el catálogo público, los lugares con coordenadas ofrecen navegación y vista en mapa. Los que todavía no tienen coordenadas conservan la acción Buscar ubicación; su flujo de selección y confirmación sigue siendo el mismo.
- La búsqueda de la biblioteca permanece visible, mientras que los filtros geográficos, de actividad, valoración y tipo se plegaron para liberar espacio vertical.
- Las alternativas de ruta del planificador ahora distinguen mejor la opción seleccionada, su distancia y duración. Los filtros de lugares se agruparon en un panel compacto.
- Se añadieron pruebas estáticas para comprobar que las acciones existentes sobrevivan al nuevo diseño y que los filtros avanzados permanezcan disponibles.

No se ejecutaron las pruebas ni se generó una compilación. La revisión visual de tarjetas, expansión de detalles, texto ampliado y orientación horizontal sigue pendiente en dispositivos Android reales.


## Tercera pasada visual: formularios y biblioteca de recorridos — 3 de diciembre de 2026

- El editor de **Mis lugares** prioriza identificación y coordenadas; clasificación geográfica, actividades/acceso y valoración privada quedan en secciones desplegables.
- Los datos de pesca habituales siguen visibles cuando el tipo de lugar es Pesca. No se quitó ningún campo editable ni se cambió su enlace con el modelo existente.
- El registro de visita de pesca separa los datos principales de las condiciones del agua, medidas de captura y notas de campo. Fecha, especie, carnada, nivel, cantidad, tamaño, condiciones y observaciones siguen guardándose con el mismo flujo.
- Los formularios mantienen el pie de acciones abajo, con botones de guardar/cancelar de al menos 48 px y superficies compatibles con los temas de RastroX.
- La biblioteca heredada de **Mis recorridos** recibe tarjetas más claras para tracks, estados destacados y selección múltiple; se mantienen los controles upstream de selección, orden, filtros y acciones.
- Las ventanas de filtros y orden tienen un marco más consistente, controles más espaciosos y colores basados en los tokens del tema. La vista de colección conserva su distribución adaptable entre lista y mapa.
- Se añadieron pruebas estáticas para comprobar que no falten campos de formulario ni se pierdan puntos de entrada de la biblioteca.

No se ejecutaron las pruebas, compilación ni APK. La revisión visual física en Android queda pendiente, en particular el desplazamiento de formularios largos y la distribución lista/mapa en orientación vertical y horizontal.


## Cuarta pasada visual: estados de la biblioteca de recorridos — 3 de diciembre de 2026

- La espera de **Mis recorridos** ahora muestra tarjetas esqueleto con la estructura aproximada de una ficha, junto al indicador de actividad; evita que el panel parezca vacío mientras llegan los datos.
- La búsqueda en curso conserva un indicador discreto y separado del contenido.
- Los estados vacíos distinguen visualmente colección, elementos compartidos, biblioteca, selección, búsqueda sin resultados y filtros demasiado restrictivos con iconografía contextual. Los textos siguen proviniendo de las traducciones existentes.
- Se mantienen intactos los eventos de ampliar búsqueda, seleccionar todos, selección múltiple, menú de acciones, orden y apertura de recorridos.
- La animación de carga usa tonos del tema y se desactiva con `prefers-reduced-motion`; los estados vacíos se compactan en pantallas de poca altura.

No se ejecutaron pruebas, compilación, CI ni APK. La validación de estos estados queda pendiente de interacción visual en Android con cargas lentas, biblioteca vacía y búsquedas sin coincidencias.


## Quinta pasada visual: configuración de proveedores y privacidad — 3 de diciembre de 2026

- La configuración de IA deja de mostrar en una columna los seis formularios completos: cada proveedor se presenta como una tarjeta desplegable con nombre, costo/notas y estado de credencial.
- La prioridad, el modelo y la clave siguen editándose con los mismos controles y enlaces de datos. No se modificó el almacenamiento ni el orden de respaldo.
- Se conserva el guardado y borrado de credenciales; los mensajes de éxito y error ahora tienen jerarquía visual y roles accesibles de estado/alerta.
- La barra de acciones queda fija al borde inferior durante el desplazamiento del formulario, con espacio para el área segura de Android.
- En pantallas anchas las tarjetas se distribuyen en dos columnas; en pantallas compactas se ajustan iconos y etiquetas. Se respeta movimiento reducido.
- Se añadieron comprobaciones estáticas para asegurar que las seis claves, prioridades, modelos y acciones sigan presentes.

No se ejecutaron pruebas, compilación ni APK. La navegación de los paneles desplegables y el pie fijo requiere verificación visual en Android real, especialmente con teclado abierto, texto ampliado y pantalla compacta.


## Sexta pasada visual: estado de preparación offline — 3 de diciembre de 2026

- El menú **Mapas sin conexión** ahora separa la cartografía visual del ruteo outdoor e informa explícitamente qué comprueba cada subsistema.
- En Android muestra el estado local real de BRouter: versión del motor, perfiles, cantidad de segmentos, regiones instaladas y fecha de datos.
- Los nombres y metadatos de región se escapan antes de presentarse en el mensaje HTML del diálogo.
- La caché de teselas no tiene inventario por región/paquete; la interfaz no inventa cobertura visual. Remite a **Comprobar preparación offline** en el Planificador para verificar el corredor de un viaje concreto, sin descargar datos.
- La confirmación tras importar cartografía identifica las capas que recibieron teselas y distingue las ya existentes.
- El diálogo adopta una superficie amplia, desplazamiento legible, contraste por tema y botones de al menos 48 px.

No se ejecutaron pruebas, compilación, CI ni APK. El inventario BRouter debe verificarse en Android con regiones instaladas y sin instalar; el diálogo y su desplazamiento requieren prueba física en pantallas compactas y con texto ampliado.


## Séptima pasada visual: navegación GPS en vivo — 3 de diciembre de 2026

- El panel flotante prioriza la instrucción de giro que el servicio Android anuncia por voz; el resumen de seguimiento deja de ocultarla.
- Los estados de ruta fuera de trazado, llegada, espera del punto inicial, precisión GPS insuficiente y GPS desactivado aparecen en alertas diferenciadas.
- Se agrega una lectura compacta de precisión del último fix aceptado, sin inventar una señal cuando Android todavía no entregó posición.
- Se muestran distancia recorrida, velocidad y tiempo en movimiento. La velocidad respeta las unidades de la actividad: ritmo para caminata, km/h para bicicleta/auto y nudos para kayak.
- Las acciones Pausar/Reanudar, Repetir, Voz y Finalizar se conservan. Los botones mantienen áreas táctiles de 48 px.
- El panel se compacta en teléfonos angostos y gana una distribución específica para horizontal de poca altura.

No se modificaron umbrales GPS, geometría de rutas, detección de desvíos ni reglas de recálculo. No se ejecutaron pruebas, compilación, CI ni APK. La precisión en movimiento, legibilidad con mapa visible, voz audible y ergonomía deben verificarse en Android físico.


## Octava pasada visual: resumen de actividad GPS — 3 de diciembre de 2026

- El modo de actividad libre deja de compartir exactamente la misma jerarquía de métricas que el modo de navegación por ruta.
- La distancia recorrida pasa a ser el dato principal; ritmo/velocidad actual, promedio y tiempo en movimiento quedan en tarjetas secundarias.
- Caminata muestra ritmo actual/promedio en min/km; bicicleta y auto muestran km/h; kayak muestra nudos.
- Al pausar, el ritmo/velocidad instantánea aparece como no disponible, mientras se conserva el promedio y el tiempo acumulado.
- Las etiquetas de estado y acciones distinguen Actividad GPS de Navegación GPS; el botón final indica **Finalizar salida** en modo actividad.
- La disposición se adapta a móviles compactos y a horizontal de poca altura. El modo ruta conserva la jerarquía de indicaciones y progreso.

Se utilizaron métricas ya presentes en el estado local de Android; no se modificaron la captura GPS, los filtros de posiciones, el cálculo de distancia ni las reglas de grabación. No se ejecutaron pruebas, compilación, CI ni APK. Debe validarse en teléfonos Android la lectura del panel en movimiento, durante pausas y al finalizar una salida.


## Novena pasada visual: resumen al guardar una salida GPS — 3 de diciembre de 2026

- Después de un guardado exitoso de la grabadora GPX, el shell muestra una tarjeta superior con distancia total, duración total, tiempo en movimiento estimado y velocidad media estimada.
- La acción principal abre la ficha del objeto **Trail** que devolvió el guardado, usando su propietario y UUID reales; no construye identificadores ni redirige a un recorrido distinto.
- La tarjeta se puede cerrar y desaparece al comenzar una grabación nueva. No se presenta si el guardado devuelve un resultado vacío o falla.
- La duración total incluye las pausas. El tiempo y la velocidad en movimiento son estimaciones calculadas con intervalos de puntos GPX, con exclusión de pausas largas y deriva casi estacionaria.
- La tarjeta respeta los temas, el área segura, objetivos táctiles y layouts de móviles compactos y orientación horizontal.

No se modificó la sesión de navegación en vivo, el servicio Android de GPS, los filtros de posiciones ni la escritura GPX. No se ejecutaron pruebas, compilación, CI ni APK. Debe verificarse el guardado y el enlace final en Android real, además de la legibilidad de la tarjeta con pantalla compacta, teclado y orientación horizontal.


## Décima pasada funcional/visual: controles coordinados de navegación y grabación — 3 de diciembre de 2026

- El panel global distingue un seguimiento GPS que no guarda GPX de una grabación GPX real. Ya no presenta el seguimiento independiente como si fuera un recorrido guardado.
- Cuando existe una grabación GPX, **Pausar salida / Reanudar salida** controla la grabadora y la guía asociada.
- **Detener guía** detiene solamente la navegación/voz y deja la grabación intacta; **Finalizar y guardar** muestra confirmación y cierra el GPX local.
- Mientras se guarda, el panel indica el estado y evita dobles acciones. El resumen posterior aparece solo cuando Trailence devuelve un recorrido guardado correctamente.
- La nueva distribución mantiene objetivos táctiles, adapta el botón de guardado a una fila completa en móviles y usa los tokens visuales de RastroX.

No se modificó el motor Android, la captura GPS, los filtros de puntos ni el formato GPX. Se agregó una prueba estática; no se ejecutaron tests, compilación, CI ni APK. Deben probarse en Android real los escenarios de navegación sin GPX, grabación libre, grabación siguiendo una ruta, pausa/reanudación, detener solo la guía y finalizar/guardar.


## Undécima pasada: protección frente a la detención accidental de una grabación — 3 de diciembre de 2026

- El comando **Detener** del menú general del recorrido ahora pide confirmación antes de cerrar y guardar el GPX, igual que el botón de parada del mapa.
- La acción destructiva se marca visualmente como peligrosa.
- Cancelar conserva la grabación activa; confirmar utiliza el flujo de guardado existente y su navegación al recorrido guardado.
- Se añadió una comprobación estática para impedir que el menú general vuelva a invocar el cierre sin confirmación.

No se modificó la captura GPS, la geometría ni el formato GPX. No se ejecutaron tests, compilación, CI ni APK; la cancelación y confirmación deben verificarse en Android físico durante una grabación real.
