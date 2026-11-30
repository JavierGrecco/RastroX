# Importación de recorridos GPX, TCX, KML y KMZ

## Formatos disponibles

- **GPX:** importación y exportación.
- **TCX:** importación de archivos `.tcx` y de archivos ZIP que los contengan.
- **KML:** importación de archivos `.kml` sueltos o incluidos en ZIP.
- **KMZ:** importación de paquetes comprimidos; RastroX busca primero `doc.kml` y, si no existe, utiliza el primer KML del paquete.
- **FIT:** pendiente de incorporar.

La importación admite varios archivos en una misma selección. El procesamiento se realiza en el dispositivo y no requiere un servidor propio.

## Conversión de TCX

El importador reconoce el elemento raíz `TrainingCenterDatabase` y transforma en memoria los datos compatibles al formato interno que ya utiliza el importador GPX:

- Cada `Activity` con puntos GPS se convierte en un recorrido.
- Cada bloque `Track` de un `Lap` se conserva como un segmento independiente; no se agrega una línea artificial entre vueltas.
- Si el TCX contiene `Courses` en lugar de actividades, se importa el track del curso y sus puntos de curso como waypoints.
- Se trasladan coordenadas GPS, altitud y fecha/hora de cada punto.
- Se descartan puntos con coordenadas ausentes, no numéricas o fuera de los rangos WGS84.

## Conversión de KML/KMZ

El importador reconoce documentos KML y los convierte en memoria para reutilizar el flujo de recorridos existente:

- `LineString` se convierte en segmentos; sus coordenadas KML `longitud,latitud[,altitud]` se validan contra rangos WGS84.
- Varias líneas de un mismo `Placemark` se mantienen como segmentos separados y no se conectan entre sí.
- Los `Point` se conservan como waypoints con nombre, descripción y altitud cuando están disponibles.
- Los tracks de la extensión Google `gx:Track` importan coordenadas, altitud y marcas de tiempo emparejadas.
- Un KML que solo contiene puntos crea un recorrido sin geometría lineal y mantiene esos elementos como waypoints; no se inventan tramos ni distancias.
- Las geometrías de polígonos y el estilo visual KML no se convierten en tracks.

En archivos KMZ se extrae el KML en memoria con el lector ZIP ya utilizado por la aplicación. No se envían los archivos a ningún servicio externo.

## Validación y límites

- Se valida XML y el elemento raíz esperado (`TrainingCenterDatabase` o `kml`).
- Se rechazan declaraciones DTD y ENTITY.
- Se descartan coordenadas ausentes, no numéricas o fuera de rango.
- TCX específico de sensores (por ejemplo, frecuencia cardíaca y cadencia) no se incorpora todavía al modelo de recorrido.
- KML/KMZ no conserva todavía estilos, iconos, overlays, imágenes adjuntas ni todas las extensiones específicas.
- FIT todavía no está habilitado.
- Un enlace web de Wikiloc no se descarga automáticamente. Hay que descargar un archivo de recorrido compatible y abrirlo/compartirlo con RastroX.

La exportación de recorridos continúa siendo GPX.
