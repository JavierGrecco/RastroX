# Destinos guardados de RastroX

## Biblioteca local

RastroX incluye una biblioteca local de destinos separada de los tracks y de los waypoints que pertenecen a un recorrido.

Cada destino guarda identificador local, nombre, descripción opcional, latitud y longitud WGS84, fechas de creación/modificación y origen (mapa, GPS, enlace compartido o ingreso manual).

## Cómo guardar un destino

La página **Mis destinos** está disponible desde el menú del perfil, incluso en el modo anónimo local.

- Tocar el mapa para elegir una posición.
- Guardar la ubicación GPS actual.
- Ingresar las coordenadas manualmente.
- Pegar coordenadas, un URI `geo:` o un enlace de Google Maps que contenga coordenadas.

Los destinos se pueden listar, editar, eliminar y volver a centrar en el mapa.

## Importación y exportación portable

La biblioteca permite exportar todos los destinos a un archivo GeoJSON estándar (`FeatureCollection` con geometrías `Point`, coordenadas `[longitud, latitud]`). También permite importar ese archivo en otro teléfono o equipo.

- Exportar genera `rastrox-destinations.geojson`.
- Importar acepta archivos `.geojson` o `.json` con una colección GeoJSON de puntos.
- Cada punto importado requiere un nombre y coordenadas dentro de los rangos WGS84.
- La importación genera IDs nuevos, por lo que no sobrescribe destinos existentes.
- Los archivos se validan antes de escribir datos. Hay un máximo de 10.000 puntos y 5 MiB por importación.

GeoJSON es un archivo portable de los destinos, no una copia completa de tracks, fotos o mapas descargados.

## Almacenamiento y privacidad

La biblioteca utiliza Dexie/IndexedDB de Trailence en una base separada por perfil de usuario. El respaldo automático local del servicio de archivos sigue habilitado. No se envían destinos a ningún backend ni se requiere una cuenta.

La base se denomina `trailence_rastrox_destinations` para que los mecanismos existentes de cierre y eliminación de datos locales la reconozcan.

## Limitaciones

- Enlaces cortos como `maps.app.goo.gl` que no incluyan coordenadas visibles aún no se resuelven automáticamente. Se puede abrir el enlace, copiar las coordenadas o elegir el punto en el mapa.
- Las teselas siguen dependiendo de las capas configuradas y de su caché offline.
- La validación de GeoJSON se cubre con pruebas unitarias; falta probar importación/exportación en un dispositivo físico.
