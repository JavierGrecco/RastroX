# Catálogo geográfico, rutas y destinos de RastroX

## Objetivo

RastroX organiza recorridos y lugares como una biblioteca geográfica local y personal. No se limita a importar archivos ni depende de una cuenta remota: la información permanece en el dispositivo y se respalda mediante los mecanismos locales de la aplicación.

La clasificación distingue tres cosas que no se deben mezclar:

1. **Recorrido:** una geometría lineal (GPX/TCX/KML/KMZ/FIT), actividad, distancia, desnivel, tiempos y procedencia.
2. **Destino o punto de interés:** una ubicación puntual o un área visitable (salto, reserva, parque, mirador, patrimonio, camping, acceso náutico, etc.).
3. **Contexto geográfico:** país, provincia/estado, departamento/partido, localidad/paraje y región turística.

Una ruta puede pasar por más de una localidad o provincia; un destino normalmente pertenece a una localidad y a una zona. El modelo y los filtros deben conservar esa diferencia.

## Qué quedó incorporado en esta fase

### Catálogo inicial de Misiones

El catálogo semilla en upstream-customizations/trailence/src/app/services/rastrox/rastrox-place-catalog.ts contiene 122 fichas con IDs estables, nombre, alias cuando se conocen, categoría, descripción, actividades sugeridas, etiquetas, contexto geográfico, condición de acceso, nivel de verificación y URL de la fuente.

- 58 registros de saltos, cascadas, arroyos y sitios de agua.
- 44 parques, reservas, áreas protegidas, paisajes y refugios de conservación.
- 20 atractivos complementarios: patrimonio jesuítico, museos, geología, turismo productivo, avistaje de aves y recreación.

El inventario se construyó combinando el mapa provincial de saltos y cascadas, la guía oficial de Rincones Turísticos, el listado regional de 34 saltos, inventarios de parques/reservas y fichas de turismo cultural y productivo. El número 122 describe fichas cargadas, no 122 lugares habilitados para visita.

Fuentes iniciales:
- Ministerio de Turismo de Misiones – Rincones Turísticos: https://misiones.tur.ar/rincones-turisticos/
- Ministerio de Turismo – Travesía por parques y reservas: https://misiones.tur.ar/travesia-por-parques-y-reservas/
- Ministerio de Turismo – Informes y contactos locales: https://misiones.tur.ar/informes/
- Ministerio de Ecología – Corredor Verde: https://ecologia.misiones.gob.ar/corredor-verde/
- Ministerio de Turismo – Ruta de las Aves: https://misiones.tur.ar/ruta-de-las-aves/
- Ministerio de Turismo – Mate Points: https://misiones.tur.ar/mate-points/
- Argentina.gob.ar – Misiones Jesuíticas de los Guaraníes: https://www.argentina.gob.ar/jefatura/turismo/viaja-por-argentina/visitar-las-misiones-jesuiticas-de-los-guaranies
- Relevamiento regional de saltos y cascadas: https://misiones.com.ar/mejores/cataratas/
- Relevamiento regional de parques y reservas: https://misiones.com.ar/mejores/parques/
- Relevamiento regional de patrimonio y museos: https://misiones.com.ar/mejores/patrimonio/

La guía turística oficial informa 24 rincones turísticos y el inventario regional de cascadas enumera 34 saltos. Son universos editoriales distintos, con diferente alcance y fecha; no se combinan como si fueran una única lista oficial.

### Ubicación y seguridad de los puntos

Cada registro incluye condición de acceso y nivel de verificación. Los estados de acceso posibles son:

- **Acceso público confirmado:** una fuente respalda el acceso público, sujeto a la operación del día.
- **Consultar antes de visitar:** hay que consultar horarios, permisos, estado del camino o habilitación.
- **Permiso privado:** predio privado o acceso sujeto a permiso.
- **Estacional o dependiente del clima:** condiciones como crecidas, lluvias y nivel del río pueden impedir la visita.
- **Desconocido:** acceso no comprobado.

Los registros sin coordenadas verificadas permanecen en el catálogo, se pueden buscar y filtrar, pero no dibujan un marcador. Al incorporarlos a Mis destinos, el usuario debe completar las coordenadas antes de guardar. Dos ubicaciones regionales cuentan con coordenadas aproximadas documentadas; la ficha deja visible su fuente y precisión.

No se infiere acceso público a partir de una coordenada. Tampoco se recomienda entrar en propiedades privadas, reservas estrictas o zonas de conservación sin permiso explícito. Para Moconá, el estado del río y la operación del parque deben confirmarse antes de viajar.

## Cómo se organiza la biblioteca

### Lugares y destinos

Cada lugar guardado conserva país y código ISO, provincia/estado y código administrativo cuando se conoce, departamento/partido, localidad o paraje, región turística, categoría principal, actividades compatibles, coordenadas, origen, fuente y enlace, condición de acceso y verificación, valoración y reseña personal privadas y locales, y datos específicos cuando corresponden (por ejemplo, información e historial de pesca).

La pantalla Mis destinos permite filtrar por texto, país, provincia, localidad, actividad, categoría y valoración personal. El catálogo semilla puede explorarse por texto, localidad, tipo de atractivo y actividad. Cada ficha se puede incorporar a la biblioteca personal, editar y exportar como GeoJSON.

Las fichas del catálogo son sugerencias reutilizables: la incorporación crea una copia personal editable; no altera el catálogo fuente. Los respaldos GeoJSON conservan los campos geográficos, las actividades, la procedencia, el estado de acceso y la valoración privada.

### Recorridos

El modelo Trail existente conserva actividad, ubicación textual, descripción, etiquetas y las estadísticas calculadas desde su track. Los filtros de Trailence ya ofrecen actividad, etiquetas, métricas y búsqueda de ubicación. En esta fase, la edición de ubicación se amplía a tres campos: **localidad/paraje · provincia/estado · país**. El valor compuesto se almacena en el campo de ubicación existente, por lo que se puede buscar por cualquiera de sus partes sin romper la compatibilidad de los recorridos antiguos.

Los recorridos importados desde Wikiloc:
- se incorporan a través de un GPX descargado por el propio usuario;
- conservan geometría, segmentos, puntos de interés/waypoints, nombre y descripción cuando vienen en el archivo;
- identifican la fuente Wikiloc cuando se reconoce en el creador o enlace;
- conservan autor, actividad original, dificultad, licencia, palabras clave y cifras publicadas solo cuando efectivamente están presentes en los metadatos del GPX;
- mantienen distancia, ascenso, descenso y perfil calculados por RastroX como valores separados de las cifras que publique el autor.

Los GPX no suelen transportar todos los campos de la ficha web. La ausencia de dificultad, comentarios, fotografías, valoraciones o duración publicada no se rellena con datos inventados. Los mapas de fondo son independientes del track: para navegar totalmente offline también debe estar importada la cartografía raster/vectorial correspondiente y los segmentos BRouter de la región.

### Organización geográfica automática de tracks: límite actual y diseño siguiente

La edición manual de la ubicación ya queda disponible. Sin embargo, clasificar automáticamente un track por todas las localidades, departamentos y provincias que atraviesa requiere polígonos administrativos offline y un proceso espacial (point-in-polygon / intersección de líneas). No alcanza con reverse-geocodificar el punto inicial.

La siguiente evolución técnica prevista es integrar un gazetteer y límites administrativos de fuente abierta/autoridad con licencia compatible, versionados por región. El proceso debería producir localidad de inicio y fin, localidades atravesadas si la geometría lo permite, departamento y provincia de inicio/fin, países/provincias cruzados, y calidad/fuente/versión del dato geográfico.

La clasificación automática debe mostrar cuándo es aproximada y permitir corrección manual. Para Misiones puede empezarse por un paquete regional; después se extiende a Argentina, Brasil y Paraguay. Hasta disponer de esos límites no se deben inventar localidades a partir de nombres de archivo ni asumir que todo un recorrido pertenece a la población más cercana.

## Google Maps y rankings

La idea de usar Google Maps para descubrir sitios bien valorados es útil como referencia **en línea**, pero sus puntuaciones, reseñas y contenidos de Places no se deben copiar a una biblioteca offline de otro proveedor. Las políticas de Google Maps Platform restringen la extracción, almacenamiento, caché y redistribución de contenido de Places; hay excepciones acotadas, como Place IDs, pero no habilitan crear un catálogo offline de reseñas y puntuaciones de Google.

Documentación:
- Places API policies: https://developers.google.com/maps/documentation/places/web-service/policies
- Google Maps Platform Terms: https://cloud.google.com/maps-platform/terms
- Google Maps Platform Service Specific Terms: https://cloud.google.com/maps-platform/terms/maps-service-terms

Por lo tanto, RastroX no incorpora estrellas, reseñas, fotos, rankings ni descripciones raspadas de Google. Una integración futura de búsqueda Google tendría que ser una consulta en vivo, con API y pantalla compatibles con sus condiciones, y no formaría parte del catálogo offline ni de los mapas OSM/BRouter.

Para el uso sin conexión se prioriza:
1. fuentes oficiales provinciales, municipales, parques nacionales y organismos de conservación;
2. datos geográficos abiertos como OpenStreetMap, con atribución y cumplimiento de ODbL;
3. licencias explícitas de cada conjunto de datos;
4. la valoración personal privada del usuario en RastroX.

OpenStreetMap: https://www.openstreetmap.org/copyright

La valoración personal es independiente de cualquier puntuación externa. Permite que el usuario califique de 1 a 5, escriba una reseña privada y ordene sus propios destinos. No representa una media pública ni una puntuación de Google. Una futura puntuación comunitaria requeriría que sus autores acepten expresamente compartir los datos y definir una licencia y política de privacidad.

## Wikiloc: importación compatible con uso personal

Wikiloc sirve como catálogo de descubrimiento y como fuente de recorridos que el autor permite descargar. El flujo de RastroX es deliberadamente explícito:
1. abrir la ficha de la ruta en Wikiloc;
2. descargar el GPX según las opciones y licencia disponibles;
3. elegir el archivo desde el importador local de RastroX;
4. revisar los datos y completar actividad/ubicación cuando falten;
5. utilizar el track sin conexión con la cartografía propia de RastroX.

RastroX no consulta automáticamente el catálogo Wikiloc, no raspa búsquedas, no copia comentarios ni mapas/teselas de Wikiloc y no transforma una descarga personal en una redistribución. La atribución y URL de origen se conservan cuando están presentes.

Condiciones de Wikiloc: https://www.wikiloc.com/wikiloc/terms_en.html

## Aportes del usuario

El usuario puede crear cualquier lugar desde el mapa, GPS o coordenadas y clasificarlo como salto, reserva, patrimonio, camping, balneario, acceso náutico, pesca, mirador, sitio de aves, experiencia de yerba mate, geología, museo u otra categoría. Puede asignar actividades múltiples, localidad, provincia, país, región, fuente, condiciones de acceso y valoración personal.

Antes de guardar un punto nuevo conviene comprobar nombre y tipo de lugar, coordenadas WGS84, localidad/provincia/país, URL o fuente que justifica la ubicación, y si es público, privado, estacional o requiere permiso.

Para lugares sensibles (por ejemplo, sitios de pesca, accesos de navegación o especies vulnerables), la ubicación queda privada dentro de la biblioteca personal. La exportación GeoJSON es una acción explícita del usuario.

## Reglas de calidad que debe mantener el catálogo

- No crear coordenadas, horarios, acceso ni servicios por inferencia.
- Mantener IDs estables y alias para evitar duplicados ortográficos (por ejemplo, Krysiuk/Krisiuk).
- Separar lugares homónimos por localidad (por ejemplo, los distintos “Dos Hermanas”).
- Mantener la fuente y la fecha de consulta de cada ficha.
- Revisar cambios de acceso, cierres, obras, crecidas y restricciones.
- No confundir un track GPX con cartografía base ni con una ruta navegable por BRouter.
- No recomendar como seguro un sendero, vado o salto sin información actual de campo.
