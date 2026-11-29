# Importación GPX inicial

## Flujo del usuario

1. Tocar "Importar archivo GPX" y elegir un archivo, o compartir/abrir un GPX desde otra aplicación.
2. RastroX copia el archivo a un archivo temporal con un límite de 25 MiB.
3. El importador valida el XML y extrae tracks, segmentos, rutas, waypoints, elevación y marcas de tiempo.
4. RastroX conserva el GPX original en almacenamiento privado de la aplicación.
5. La pantalla muestra nombre, cantidad de puntos, segmentos, waypoints y distancia calculada.

## Límites de esta entrega

- Solo se importa GPX. TCX, KML, KMZ, FIT y GeoJSON están pendientes.
- Aún no hay mapa; esta entrega crea y muestra la biblioteca local de archivos.
- No se importa un recorrido desde una página web o un enlace de Wikiloc. Se debe abrir/compartir el archivo GPX descargado desde Wikiloc u otra plataforma.
- El archivo original se conserva para no perder extensiones o metadatos que el parser aún no interprete.

## Tratamiento seguro

- Tamaño máximo: 25 MiB.
- Se deshabilitan DTD y entidades XML externas.
- Se comprueba que el elemento raíz sea GPX.
- Se validan latitud y longitud mediante GeoPoint.
- Los segmentos separados se mantienen separados; no se mide ni dibuja una conexión artificial entre ellos.
- Los timestamps no reconocidos se conservan en el archivo original y se omiten del modelo interpretado.

## Almacenamiento

Los archivos se guardan en el directorio privado files/routes/ de la aplicación. Android elimina ese almacenamiento al desinstalar la aplicación. Por eso, antes de confiar en la biblioteca como único archivo, todavía hay que implementar exportación y restauración de copias de seguridad.
