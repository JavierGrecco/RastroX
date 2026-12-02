# Cartografía de Argentina, Brasil y rutas de Misiones

## Situación actual de RastroX

La app principal usa el mapa web de Trailence con teselas raster. Ya puede importar un ZIP local en formato RastroX (manifiesto rastrox-map-pack.json y teselas tiles/{z}/{x}/{y}.png|jpg|webp) a la caché existente. La app no descarga mapas ni teselas.

Ese importador no convierte todavía archivos PBF, GeoPackage, MBTiles vectoriales, BRouter .rd5 ni Mapsforge .map. Son formatos y motores diferentes; no deben tratarse como si fueran teselas PNG.

## Fuentes cartográficas abiertas que conviene preparar

Consulta de fuentes: 30 de noviembre de 2026.

| Extracto OSM | Tamaño publicado | Uso propuesto |
|---|---:|---|
| Argentina completo | 417 MB PBF | fuente para extraer Misiones y mantener actualizaciones |
| Brasil completo | aproximadamente 2,0 GB PBF | demasiado grande para distribuir en el teléfono como primer paquete |
| Brasil Sur (Sul) | aproximadamente 412 MB PBF | base regional para PR, SC y RS; no sustituye el recorte fronterizo de Misiones |

Fuentes de descarga:
- https://download.geofabrik.de/south-america/argentina.html
- https://download.geofabrik.de/south-america/brazil.html
- https://download.geofabrik.de/south-america/brazil/sul.html

### Primera región recomendada

No incluiría Argentina y Brasil enteros en el APK. Para una primera región útil propongo un recorte que cubra Misiones y una franja de frontera del lado brasileño, con un área adicional alrededor de Oberá, San Ignacio, El Soberbio, Saltos del Moconá, Salto Encantado, Iguazú y accesos.

El PBF de Argentina y el de Brasil Sur pueden ser fuentes para producir un recorte más pequeño con Osmium/pyosmium. Hay que conservar la atribución OSM y cumplir ODbL cuando se redistribuyan bases derivadas.

## Cómo generar mapas realmente offline

La secuencia recomendada es:

1. obtener PBF de Geofabrik u otra fuente con licencia/permiso compatible;
2. recortar por región y filtrar carreteras, caminos, senderos, hidrografía, POI y límites;
3. generar datos de ruteo BRouter (.rd5) con elevación;
4. generar la representación visual que consumirá RastroX;
5. empaquetar datos y atribuciones;
6. importar el paquete desde almacenamiento local;
7. verificar que abrir una región no haga ninguna llamada de red.

El renderizador actual usa Leaflet raster. Para conservarlo, el primer camino es generar teselas raster propias PNG/JPEG/WebP y empaquetarlas con el formato ZIP existente. Para disponer de un mapa vectorial de verdad, hará falta incorporar un renderer compatible con MVT/MBTiles/PMTiles (por ejemplo MapLibre) o una librería nativa como Mapsforge; no basta con copiar un archivo MBTiles al caché de imágenes.

No se deben crear paquetes offline a partir de descargas masivas de tile.openstreetmap.org: su política prohíbe prefetch, scraping y archivos de teselas offline. Se deben renderizar teselas propias desde datos PBF o usar un proveedor que permita expresamente la descarga offline. Véase https://operations.osmfoundation.org/policies/tiles/.

## Elevación

Copernicus DEM GLO-30/GLO-90 ofrece cobertura mundial y licencia gratuita con condiciones de atribución. Es un candidato adecuado para generar un modelo local de elevación para Argentina/Brasil, calcular perfiles y completar GPX sin altitud. No se debe usar una llamada web durante el análisis: el DEM se prepara al crear el paquete regional.

Atribución requerida para productos derivados de Copernicus WorldDEM-30:
© DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA. Si el DEM se modifica, la atribución debe indicar que fue producido usando Copernicus WorldDEM-30. Confirmar el texto aplicable al producto/instancia exactos antes de redistribuir cada paquete.

Fuente: https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM

## Rutas de Misiones: Wikiloc como índice de descubrimiento

Wikiloc resulta útil para descubrir recorridos reales, nombres, distancias, desnivel y autores. En la consulta del 30 de noviembre de 2026 aparecen, entre otros:

| Zona / actividad | Ruta de referencia | Datos publicados |
|---|---|---|
| Oberá / cicloturismo | Oberá – Panambí | 25,39 km, +317 m, fácil |
| Oberá / cicloturismo urbano | Rutas de cicloturismo de Oberá | 24,10 km, +399 m, moderado |
| Salto Encantado / trekking | Sendero Salto La Olla y Salto Picaflor | 5,02 km, +172 m, moderado |
| Salto Encantado / senderismo | Rutas de Salto Encantado | 3,06 km, +87 m, fácil |
| Salto Encantado / MTB | Salto Encantado – Mountain Bike | 8,13 km, +122 m, fácil |
| Salto Encantado / todo terreno | Salto Encantado – Dos de Mayo, Ruta 220 | 42,10 km, +510 m, moderado |
| Moconá / senderismo | Sendero Chachi | 2,15 km, +61 m, moderado |
| Moconá / senderismo | Senderos Místico y Chachí | 2,61 km, +36 m, fácil |
| Misiones / trekking | Rutas de senderismo de Misiones | incluye senderos de parques y selva |
| Misiones / MTB | Rutas outdoor de Misiones | incluye tramos largos por Yabotí y Caa-Yarí |

Enlaces:
- Oberá, cicloturismo: https://es.wikiloc.com/rutas/cicloturismo/argentina/misiones/obera
- Salto Encantado, senderismo/MTB/4x4: https://es.wikiloc.com/rutas/outdoor/argentina/misiones/salto-encantado
- Misiones, senderismo: https://es.wikiloc.com/rutas/senderismo/argentina/misiones
- Misiones, todas las actividades: https://es.wikiloc.com/rutas/outdoor/argentina/misiones
- Sendero Chachi, Moconá: https://es.wikiloc.com/rutas-senderismo/sendero-chachi-223100619

Estas estadísticas son las que publica Wikiloc en sus fichas y pueden variar si el autor actualiza el track. No sustituyen una verificación en el terreno: parques, saltos, reservas, caminos privados y accesos pueden tener horarios, permisos o cierres.

### Qué haremos con Wikiloc

- mostrar enlaces de descubrimiento por región y actividad;
- permitir que el usuario descargue un GPX cuando la plataforma y la licencia de esa ruta lo permitan y luego lo importe en RastroX;
- guardar procedencia, autor, URL y fecha de importación junto al recorrido;
- destacar rutas marcadas expresamente como abiertas, respetando la licencia indicada.

No vamos a raspar resultados ni clonar la base de rutas. Los términos de Wikiloc prohíben la extracción/reutilización sustancial o sistemática de su base de datos; las rutas marcadas con licencia abierta siguen sujetas a esa licencia y a las condiciones de acceso establecidas por Wikiloc.

Condiciones: https://www.wikiloc.com/wikiloc/terms_en.html

## Náutica y pesca

OpenSeaMap aporta datos de señales, boyas y elementos náuticos que pueden complementar el mapa. Sus datos OSM son ODbL y sus teselas náuticas CC BY-SA 2.0, con atribución y obligaciones de compartir igual. OpenSeaMap advierte que no reemplaza cartas náuticas oficiales.

Fuentes:
- https://openseamap.org/index.php?L=1&id=faq
- https://openseamap.org/en/imprint

Para Misiones y los ríos Paraná, Uruguay e Iguazú, no debe inferirse navegabilidad ni profundidad solo porque el mapa muestre un río. Se necesitarán cartas oficiales, profundidad, caudal, obstáculos, presas, rápidos, bajantes y restricciones de navegación. Los lugares de pesca guardados por el usuario son privados/locales y no dependen de esa capa.

## Decisión de integración

- **BRouter:** el repositorio completo ya está incorporado en `upstream/brouter/`, fijado a `v1.7.10` (`4d2639af77ea5ed9c30d3e400764eb6f9e8522da`, MIT) y validado en CI con su Gradle Wrapper. Es integración runtime en el APK principal: incluye cinco módulos Java y el plugin Capacitor; calcula rutas con segmentos locales instalados, guarda recorridos GPX en Trailence y no realiza fallback remoto. El primer pipeline regional prepara dos segmentos oficiales para Misiones; el paquete debe probarse en campo antes de recomendar rutas.
- **Copernicus DEM:** incorporar como datos regionales procesados, no como una API online; GLO-90 es la vía inicial más predecible si no se dispone de autorización para GLO-30 Public.
- **OpenSeaMap:** capa temática opcional con sus licencias y límites, no carta oficial.
- **Mapsforge:** el prototipo Kotlin ya lo explora, pero no es el renderer del APK principal; estudiar integración con el mapa activo.
- **Wikiloc:** fuente de descubrimiento y archivos GPX obtenidos por el usuario, nunca scraping masivo. RastroX añade un flujo de importación guiada y conserva la procedencia/metadatos disponibles en el GPX.
- **Catálogo geográfico de destinos:** 122 fichas semilla de Misiones (saltos/cascadas, reservas y parques, patrimonio, geología, aves, Mate Points y recreación); cada una conserva fuente, verificación y estado de acceso. Ver `docs/CATALOGO_GEOGRAFICO_Y_DESTINOS.md`.
- **Google Maps:** no copiar reseñas, estrellas, rankings ni contenido de Places a la biblioteca offline. Su uso futuro debe ser consulta externa/en vivo bajo las políticas de Google; RastroX mantiene valoración personal privada y datos abiertos/ oficiales para uso sin conexión.

## Estado de cobertura

A fecha 30/11/2026 RastroX todavía no contiene una cartografía visual completa de Argentina/Brasil: el mapa offline visible sigue dependiendo de paquetes raster. Para ruteo, el pipeline regional ya prepara los dos tiles BRouter que cubren el primer recorte de Misiones y su franja fronteriza, pero deben importarse y validarse con rutas de referencia. El renderer vectorial MVT/PMTiles sigue siendo una tarea distinta y pendiente.
