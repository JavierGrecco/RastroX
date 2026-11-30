# Importación de recorridos GPX y TCX

## Formatos disponibles

- **GPX:** importación y exportación.
- **TCX:** importación de archivos `.tcx` y de archivos ZIP que los contengan.
- **KML/KMZ/FIT:** pendientes de incorporar.

La importación admite varios archivos en una misma selección. El procesamiento se realiza en el dispositivo y no requiere un servidor propio.

## Conversión de TCX

El importador reconoce el elemento raíz `TrainingCenterDatabase` y transforma en memoria los datos compatibles al formato interno que ya utiliza el importador GPX:

- Cada `Activity` con puntos GPS se convierte en un recorrido.
- Cada bloque `Track` de un `Lap` se conserva como un segmento independiente; no se agrega una línea artificial entre vueltas.
- Si el TCX contiene `Courses` en lugar de actividades, se importa el track del curso y sus puntos de curso como waypoints.
- Se trasladan coordenadas GPS, altitud y fecha/hora de cada punto.
- Se descartan puntos con coordenadas ausentes, no numéricas o fuera de los rangos WGS84.
- Si no queda ningún punto GPS válido, el archivo se rechaza.

Los datos TCX específicos de sensores (por ejemplo, frecuencia cardíaca o cadencia) no se convierten todavía al modelo de recorrido. La conversión no inventa esos valores ni distancias. La exportación sigue siendo GPX.

## Validación

- Se valida el XML y el tipo de documento.
- Se rechazan declaraciones DTD y ENTITY.
- Se rechazan archivos TCX sin recorridos con puntos GPS utilizables.
- Los nombres y espacios de nombres XML de TCX se manejan por nombre local, no por un prefijo fijo.

## Limitaciones

- Un enlace web de Wikiloc no se descarga automáticamente como archivo de ruta. Para importar un recorrido de esa plataforma hay que descargar el archivo compatible y abrirlo/compartirlo con RastroX.
- KML, KMZ y FIT todavía no están habilitados.
- La conversión TCX importa los campos de recorrido enumerados arriba; los metadatos o extensiones que no estén en ese modelo no se conservan como campos editables.
