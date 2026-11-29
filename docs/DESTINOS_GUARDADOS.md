# Destinos guardados de RastroX

## Primera versión

RastroX incluye una biblioteca local de destinos separada de los tracks y de los waypoints que pertenecen a un recorrido.

Cada destino guarda:
- Identificador local.
- Nombre y descripción opcional.
- Latitud y longitud en WGS84.
- Fecha de creación y última modificación.
- Origen: toque en mapa, GPS, enlace compartido o ingreso manual.

## Cómo guardar un destino

La página **Destinos guardados** está disponible desde el menú del perfil, incluso en el modo anónimo local.

- Tocar el mapa para elegir una posición.
- Guardar la ubicación GPS actual.
- Ingresar las coordenadas manualmente.
- Pegar coordenadas, un URI `geo:` o un enlace de Google Maps que contenga coordenadas.

Un enlace corto (por ejemplo, `maps.app.goo.gl`) no contiene necesariamente coordenadas legibles. Esta versión no lo resuelve por Internet: el usuario puede abrirlo, copiar las coordenadas o seleccionar el punto directamente en el mapa.

Los destinos se pueden listar, editar, eliminar y volver a centrar en el mapa.

## Almacenamiento y privacidad

La biblioteca utiliza el sistema Dexie/IndexedDB existente de Trailence. Se crea una base de datos separada por perfil de usuario, con respaldo local habilitado a través del servicio de archivos existente. No se envían los destinos a un backend ni se requiere una cuenta.

La base se denomina `trailence_rastrox_destinations` para que los mecanismos existentes de cierre y eliminación de datos locales la reconozcan.

## Limitaciones y próximos pasos

- La página muestra los puntos sobre el mapa activo; las teselas siguen dependiendo de las capas configuradas y de su caché offline.
- La interpretación de enlaces está limitada a coordenadas embebidas en la URL o URI.
- La exportación/importación de destinos en GeoJSON/GPX y su inclusión en un ZIP portable se desarrollarán en la siguiente iteración.
- Las pruebas automatizadas cubren rangos geográficos y formatos de coordenadas; falta la validación en dispositivo físico.
