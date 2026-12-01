# BRouter Misiones y frontera Brasil

Paquete regional de ruteo offline para RastroX, generado desde los segmentos oficiales semanales de BRouter.

## Contenido

- `rastrox-brouter-misiones.zip`: paquete importable por la app.
- `rastrox-brouter-pack.json`: manifiesto regional y checksums individuales de los segmentos.
- `rastrox-brouter-misiones.zip.sha256`: SHA-256 del ZIP versionado.

El paquete incluye los segmentos `W55_S30.rd5` y `W60_S30.rd5` para la región delimitada por `west=-57.5, south=-28.5, east=-53.5, north=-25.5`. La cobertura es parcial, incluye una franja fronteriza de Brasil y no debe interpretarse como cobertura completa de Misiones.

## Instalar en Android

1. Descargar `rastrox-brouter-misiones.zip` desde este directorio del repositorio.
2. En RastroX, abrir cualquier mapa.
3. Abrir **Mapas sin conexión** → **Importar datos de ruteo outdoor**.
4. Elegir el ZIP y esperar la confirmación de importación.

El paquete de ruteo no incluye teselas de cartografía visual. Para ver el mapa sin Internet también hay que importar un paquete raster XYZ/TMS compatible.

## Actualización y procedencia

El workflow `.github/workflows/brouter-misiones-pack.yml` obtiene los segmentos desde el índice oficial `https://brouter.de/brouter/segments4/`, exige una fecha coincidente y valida los tamaños publicados, empaqueta el ZIP y actualiza este directorio en la rama de trabajo.

Los segmentos derivan de datos de OpenStreetMap y se distribuyen como extractos BRouter bajo ODbL-1.0. Se conserva la atribución `© OpenStreetMap contributors`. El motor BRouter se distribuye por separado bajo MIT.

Los ZIPs regionales se conservan en Git porque son datos de la aplicación, no artefactos temporales de CI. La copia de Actions sigue disponible para verificar la ejecución, pero no es la única ubicación del paquete.
