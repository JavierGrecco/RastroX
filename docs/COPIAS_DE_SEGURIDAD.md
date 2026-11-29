# Copias de seguridad portables

## Uso

- Exportar copia de seguridad abre el selector de documentos de Android para crear un archivo ZIP.
- El usuario puede guardarlo en almacenamiento local, tarjeta SD, una computadora conectada o un proveedor de nube que aparezca en el selector (por ejemplo, Google Drive si está instalado y configurado).
- Restaurar copia de seguridad abre un ZIP previamente generado por RastroX.
- La restauración agrega recorridos y destinos y evita volver a agregar duplicados conocidos.

## Qué contiene

- Archivos GPX originales de la biblioteca.
- Nombres asociados a los archivos GPX.
- Destinos guardados: nombre, coordenadas, notas, categoría y fuente, incluidas las ubicaciones guardadas directamente desde GPS.
- Manifiesto con formato y versión de la copia.

## Qué no contiene todavía

- Archivos Mapsforge .map. Pueden ocupar cientos de MB y se vuelven a importar desde la fuente cartográfica.
- Fotos georreferenciadas, grabaciones deportivas futuras, ajustes y datos de sensores.
- Sincronización automática entre dispositivos.

## Seguridad y validación

- Límite de 25 MiB por archivo extraído.
- Límite de 512 MiB por copia expandida y 5.000 archivos.
- Rechaza rutas absolutas, secuencias de traversal y entradas fuera del formato esperado.
- Valida cada GPX antes de agregarlo.
- Verifica rangos de latitud y longitud.
- Las rutas se comparan con SHA-256 para evitar duplicados idénticos.

## Privacidad

El respaldo es un archivo del usuario. RastroX no lo envía a ningún servidor. Al elegir Google Drive en el selector, la transferencia la maneja el proveedor de documentos de Android; RastroX no necesita mantener un backend ni una cuenta propia.
