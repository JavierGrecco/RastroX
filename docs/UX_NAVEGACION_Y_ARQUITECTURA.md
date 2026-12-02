# Navegación y arquitectura de experiencia de RastroX

## Decisión de producto

La navegación debe organizarse por lo que la persona quiere hacer, no por la tecnología que lo hace posible.

Los tres trabajos principales son:

1. **Actividad:** salir, registrar, seguir o revisar una actividad outdoor/deportiva.
2. **Explorar:** descubrir recorridos, naturaleza, atractivos y lugares de interés.
3. **Viajes:** preparar un desplazamiento entre lugares, comparar rutas y elegir paradas interesantes.

A esos trabajos se suma **Mi biblioteca**, que reúne lo que la persona guarda o produce: recorridos, actividades, lugares y paquetes offline. La configuración, los proveedores de IA y las claves se mantienen fuera de la navegación principal, en el menú de cuenta/perfil.

No convertir BRouter, GPX, OpenStreetMap, IA, Overpass, mapas raster o proveedores de API en secciones principales. Son motores, formatos o herramientas; la persona no debería necesitar conocerlos para usar RastroX.

## Qué recomienda la industria y qué patrones se repiten

### Apple Human Interface Guidelines

Apple define la barra de pestañas como navegación entre secciones de primer nivel, no como un lugar para poner acciones. Recomienda usar solo las pestañas necesarias, mantenerlas visibles dentro de cada sección, incluir etiquetas claras y evitar desbordamientos de opciones. Para estructuras complejas, contempla barras laterales adaptables.

Fuente: https://developer.apple.com/design/human-interface-guidelines/tab-bars/

### Samsung One UI

La guía de One UI recomienda cuatro pestañas de texto o menos para navegación inferior, con cinco como máximo. Cada pestaña debe tener su propia vista y permanecer visible al recorrer el contenido. También divide la pantalla entre una zona superior de lectura y una zona inferior de interacción que queda más cerca del pulgar.

Fuente: https://design.samsung.com/global/contents/one-ui/download/oneui_design_guide_eng.pdf

### Komoot

Komoot separa conceptos que RastroX también debe distinguir: rutas guardadas para el futuro y actividades completadas. Sus áreas de producto son Home (inspiración), Routes (mapa y planificación), Navigation (seguir una ruta), Record (grabar una actividad) y Profile (contenido propio, estadísticas y configuración).

Esto respalda que “planificar un recorrido”, “navegarlo” y “haberlo completado” no son la misma cosa, aunque compartan geometría.

Fuente: https://support.komoot.com/hc/en-us/articles/10194701438234-Get-started-with-komoot

### AllTrails

AllTrails acerca en un mismo flujo el mapa, la ruta elegida, la navegación y el registro: el usuario puede abrir una ruta, ir a Navigate, empezar a grabar y terminar/guardar la actividad. La selección del tipo de actividad se hace durante el flujo de navegación, no como una sección técnica independiente.

Fuentes:
- https://support.alltrails.com/hc/en-us/articles/360059000272-Navigate-feature-overview
- https://support.alltrails.com/hc/en-us/articles/360019244391-How-to-track-and-record-an-activity

### Google Maps

Google separa Explore (descubrir dónde ir) de You (lugares y listas guardados). Las funciones de cuenta, configuración y mapas sin conexión quedan en el perfil, en vez de ocupar pestañas principales.

Fuentes:
- https://support.google.com/maps/answer/144349
- https://support.google.com/maps/answer/9948049

## Criterio inspirado en Steve Jobs

No podemos afirmar literalmente cómo habría diseñado Steve Jobs RastroX. Sí podemos aplicar una disciplina que él expresó públicamente: foco, simplicidad y decir que no a ideas buenas que distraen de las pocas experiencias esenciales. El objetivo no es quitar capacidad, sino esconder complejidad hasta que la persona la necesite.

Fuentes:
- Entrevista de BusinessWeek de 2004 reproducida en https://signalvnoise.com/archives/000887
- Harvard Business Review, “The Real Leadership Lessons of Steve Jobs”: https://hbr.org/2012/04/the-real-leadership-lessons-of-steve-jobs

Aplicación concreta:
- Mostrar tres decisiones claras: Actividad, Explorar o Viajes.
- No mostrar nombres de motores, formatos ni proveedores en la primera pantalla.
- Pedir detalles solo después de que el usuario eligió una tarea.
- Mantener una terminología consistente: recorrido planificado, actividad realizada, lugar guardado y viaje.
- Poner opciones avanzadas en herramientas contextuales o en Ajustes.
- Evitar duplicar acciones en distintas secciones si llevan al mismo resultado sin explicar la diferencia.

## Arquitectura recomendada

### Inicio

Es un panel de acceso y continuidad, no un catálogo de motores. Debe contestar: “¿Qué puedo hacer ahora?” y “¿Dónde retomo lo último que estaba haciendo?”.

### Actividad y deporte

Contiene:
- Iniciar/registrar una salida desde el flujo de actividad disponible.
- Elegir el tipo de actividad: senderismo, trekking, running, trail, MTB, gravel, ciclismo, kayak, etc.
- Seguir o navegar un recorrido seleccionado.
- Crear/editar un recorrido planificado.
- Importar GPX, TCX, KML, KMZ o FIT.
- Ver actividad completada, estadísticas, desnivel y métricas.

Regla de modelo:
- **Recorrido planificado**: algo que la persona quiere hacer.
- **Actividad**: algo que la persona realizó o está registrando.
Al completar un recorrido guiado, puede convertirse en actividad, pero los dos conceptos no deben confundirse.

### Explorar

Es la puerta para descubrir:
- Recorridos y tracks de otras personas cuando exista una fuente y un permiso de uso compatible.
- Lugares turísticos y naturales: saltos, cascadas, parques, reservas, playas, miradores, patrimonio, campings y accesos.
- Búsqueda por mapa, zona, tipo de lugar y actividad.
- Fichas con ubicación, fuente, nivel de verificación y condición de acceso.

Wikiloc es un catálogo externo para descubrimiento y descarga por parte del usuario; RastroX importa el archivo GPX elegido por la persona. No debe prometer un catálogo Wikiloc integrado, ni copiar sus mapas, reseñas o base de datos.

El catálogo offline curado actual es Misiones. Debe indicarse como cobertura inicial, no como cobertura global.

### Viajes

Es el planificador de desplazamientos, especialmente por carretera:
- Origen, destino y ruta alternativa.
- Lugares atractivos en el corredor y cerca del destino.
- Distancia del lugar al corredor separada del desvío real por carretera.
- Paradas y desvíos que el usuario elige.
- Investigación web y asistencia IA con fuentes.
- Guardar el plan o las variantes como recorridos.

El planificador no debe confundirse con la grabación deportiva. Sus consultas online requieren confirmación explícita y se explican antes de enviar datos.

### Mi biblioteca

Reúne el contenido personal en vistas filtrables:
- Recorridos planificados e importados.
- Actividades realizadas.
- Lugares y destinos guardados.
- Mapas y regiones disponibles sin conexión.

Una futura pantalla unificada de biblioteca puede ofrecer filtros por tipo, actividad, país/provincia/localidad y fecha. En la implementación actual, recorridos y destinos todavía se abren en pantallas separadas; no se debe dar a entender que ya existe una biblioteca unificada.

### Ajustes y privacidad

No es una sección principal del producto. Está en el menú de perfil/cuenta e incluye:
- Privacidad y autorizaciones de red.
- Proveedores y claves IA.
- Prioridades, cuotas y opción de proveedores pagos.
- Preferencias y datos locales.

Las funciones offline se encuentran dentro del mapa o de la biblioteca: descargar/importar cartografía y segmentos regionales, verificar su cobertura y gestionar almacenamiento. BRouter es el motor de ruteo interno, no el nombre visible de una sección para usuarios comunes.

## Navegación global: propuesta

Si en una fase posterior se incorpora una barra de navegación persistente, el límite será de cinco entradas y cada una debe abrir una sección completa:

- **Inicio**
- **Explorar**
- **Actividad**
- **Viajes**
- **Biblioteca**

El perfil/menú superior contiene Ajustes. No agregar una pestaña adicional para Mapas offline, BRouter, IA, Importar o Configuración. Esas son acciones o herramientas que pertenecen a una sección.

La barra persistente requiere adaptar y probar la navegación base de Trailence/Capacitor. No se debe simular una tab bar con enlaces duplicados dentro de una página ni ocultar la navegación nativa a medias. Para esta fase, el home funciona como hub de tres tareas principales y accesos secundarios a Mi biblioteca; la propuesta de tab bar queda como evolución de arquitectura, no como funcionalidad ya entregada.

## Cambios aplicados en esta fase

- Inicio reordenado en tres intenciones principales: **Actividad y deporte**, **Explorar naturaleza y lugares** y **Planificar un viaje**.
- Añadida una zona secundaria **Mi biblioteca** con accesos a recorridos, destinos y mapas offline.
- La configuración y privacidad sale del contenido principal del home y pasa al menú de cuenta.
- El usuario ve “Mapas sin conexión”; BRouter se mantiene como motor interno y se menciona solo donde aporta contexto.
- La importación desde Wikiloc se comunica como importación de archivo descargado por el usuario, no como catálogo integrado.

El menú principal de RastroX añade accesos directos traducidos a **Mis lugares**, **Viajes**, **Mis colecciones** y **Ajustes RastroX**. Se conserva **Iniciar actividad** como acción de grabación directa. Los accesos nuevos son activables con Enter y Espacio, además de toque; las herramientas de cartografía y BRouter permanecen contextuales dentro del mapa.

## Consistencia visual, accesibilidad y temas

Ajustes → Preferencias visuales ofrece cuatro opciones: **Claro**, **Intermedio**, **Oscuro** y **Sistema**. Intermedio es una paleta cálida de bajo brillo, independiente del tema del teléfono. Sistema sigue en vivo los cambios de apariencia del sistema operativo. Las preferencias permanecen en el dispositivo.

Los componentes de aplicación usan variables semánticas Ionic y tokens RastroX para fondo, superficie, texto principal/secundario, acción primaria, estados y foco. El panel de navegación GPS, avisos de posición y acciones flotantes se adaptan al tema activo; el panel mantiene acciones grandes y etiquetas accesibles. Los controles de mapa conservan una superficie contrastada respecto de la cartografía, cuyo modo claro/oscuro es independiente del tema de la interfaz.

La nueva prueba automatizada `scripts/tests/test_rastrox_theme_contrast.py` comprueba ratios de contraste WCAG AA (4,5:1 como mínimo) para texto, botones, estados y foco en las tres paletas manuales. La prueba no sustituye inspección de cada componente real ni pruebas de legibilidad con imágenes o datos de usuario.

La inspección manual previa a una entrega debe recorrer pantallas principales en los cuatro modos, tamaño de texto normal/ampliado, objetivos táctiles normales/ampliados, pantalla compacta, pantalla grande y orientación horizontal. La guía de comprobación y los límites de la auditoría están en [REVISION_UX_VISUAL.md](REVISION_UX_VISUAL.md).

## Próximas mejoras de UX

1. Crear un flujo “Iniciar actividad” directo y evidente, sin tener que deducir que se empieza desde la colección/mapa.
2. Separar visualmente en Explorar el catálogo de lugares y la búsqueda/importación de recorridos.
3. Convertir Mi biblioteca en una única pantalla con secciones/segmentos para recorridos, actividades, lugares y mapas.
4. Añadir un estado de cobertura offline por región que explique qué cartografía y qué datos de ruteo están instalados.
5. Diseñar y probar navegación inferior persistente en Android pequeño, Android grande/tablet y web antes de adoptarla.
6. Agregar pruebas de navegación, accesibilidad, estados vacíos y rutas desde cada tarjeta del home.

