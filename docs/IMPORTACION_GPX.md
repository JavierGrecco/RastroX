# Importación de recorridos GPX, TCX, KML, KMZ y FIT

## Formatos disponibles

- **GPX:** importación y exportación.
- **TCX:** importación de archivos `.tcx` y de archivos ZIP que los contengan.
- **KML:** importación de archivos `.kml` sueltos o incluidos en ZIP.
- **KMZ:** importación de paquetes comprimidos; RastroX busca primero `doc.kml` y, si no existe, utiliza el primer KML del paquete.
- **FIT:** importación de actividades y cursos desde archivos `.fit` sueltos o dentro de ZIP.

La importación admite varios archivos en una misma selección. El procesamiento se realiza en el dispositivo y no requiere un servidor propio.

## Conversión FIT

RastroX integra el proyecto completo [jimmykane/fit-parser](https://github.com/jimmykane/fit-parser) como submódulo local en `upstream/fit-parser/`, fijado al commit `5c3f60d87b24ef2978daa888c8632b9f6ff5f9b8` y bajo licencia MIT. La aplicación importa directamente su código TypeScript; no instala un paquete npm de FIT ni llama a servicios externos para leer archivos. El parser recibe el `ArrayBuffer` local y valida estructura y ambos CRC en modo estricto.

- Los registros GPS se convierten en puntos; se preservan altitud, timestamp y velocidad cuando están disponibles.
- Frecuencia cardíaca, cadencia, potencia, distancia acumulada, temperatura, pendiente, velocidad vertical y demás campos numéricos del registro se guardan como métricas deportivas del punto.
- Las vueltas FIT se convierten en segmentos GPX independientes; si los límites no cubren todos los registros, se usa la secuencia plana para no perder puntos.
- Se conservan estadísticas de sesiones y vueltas, zonas de frecuencia cardíaca y potencia, splits, datos de actividad y métricas de usuario.
- También se conservan definiciones de campos de desarrollador, bytes de campos de desarrollador y mensajes que no tienen correspondencia en el perfil.
- Los puntos de curso FIT se conservan como waypoints.
- Se admiten varios archivos FIT concatenados dentro de una misma entrada y se mantiene su orden.
- Se aceptan actividades y cursos FIT; otros tipos se rechazan.
- Nunca se inventan coordenadas, elevaciones ni horarios a partir de promedios o resúmenes.

El parser completo, su perfil, decoder, encoder, lector raw estricto, ejemplos, pruebas, documentación y aviso MIT están en el submódulo `upstream/fit-parser/`. El aviso se copia a los recursos de la aplicación durante la inicialización.

Las métricas por punto se guardan en el modelo local y las estadísticas de actividad en el recorrido. Las extensiones RastroX las preservan en el round-trip GPX. La importación FIT y su conversión se ejecutan íntegramente en el dispositivo, sin llamadas de red.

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

## Validación y límites generales

- Se valida XML y el elemento raíz esperado en TCX/KML.
- Se rechazan declaraciones DTD y ENTITY.
- FIT exige cabecera válida, integridad CRC y mensajes decodificables.
- Se descartan coordenadas ausentes, no numéricas o fuera de rango.
- Un enlace web de Wikiloc no se descarga automáticamente. Hay que descargar un archivo de recorrido compatible y abrirlo/compartirlo con RastroX.

La exportación de recorridos continúa siendo GPX.
