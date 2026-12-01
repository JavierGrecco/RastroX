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
