# Paquetes de mapas offline RastroX

RastroX puede incorporar mapas desde ZIP locales. La importación no descarga datos ni consulta a ningún proveedor: lee el archivo seleccionado, valida sus teselas y las guarda en la caché local que ya utiliza el mapa.

## Estructura del paquete

La raíz del ZIP debe contener un manifiesto y una carpeta `tiles`:

```text
mi-mapa.zip
├── rastrox-map-pack.json
└── tiles/
    ├── 8/
    │   └── 72/
    │       ├── 103.png
    │       └── 104.png
    └── 9/
        └── 145/
            └── 207.png
```

El manifiesto tiene este formato:

```json
{
  "format": "rastrox-map-pack",
  "version": 1,
  "layer": "osm",
  "scheme": "xyz",
  "tileMimeFormat": "image/png"
}
```

`layer` debe coincidir con el identificador de una capa incluida en RastroX. `scheme` puede ser `xyz` o `tms`; las coordenadas TMS se convierten a XYZ durante la importación. Se admiten PNG, JPEG y WebP, siempre que coincidan con el formato de tesela de la capa elegida.

## Crear un paquete sin Internet

El repositorio incluye `scripts/create-rastrox-map-pack.py`, que solo usa la biblioteca estándar de Python. La carpeta de origen debe contener `tiles/z/x/y.png` (o jpg/webp):

```bash
python3 scripts/create-rastrox-map-pack.py \
  --source ./mi-mapa \
  --layer osm \
  --scheme xyz \
  --output ./mi-mapa-rastrox.zip
```

Para una fuente TMS, cambia `--scheme xyz` por `--scheme tms`. El script infiere el MIME a partir de la extensión y rechaza rutas o coordenadas inválidas.

## Importar en RastroX

1. Abrir cualquier pantalla que tenga un mapa: Actividad y deporte, Explorar, Planificar un viaje o Mis lugares.
2. Abrir el menú de herramientas y elegir **Mapas sin conexión**.
3. Elegir **Importar cartografía base** y seleccionar el ZIP de teselas.
4. Volver a abrir **Mapas sin conexión** y elegir **Importar datos de ruteo outdoor** para instalar, por separado, el ZIP regional BRouter.
5. Esperar la notificación de cada importación.

Las teselas se guardan en la base local de mapas de Trailence, bajo la misma clave de capa/zoom/X/Y que usa el renderizador. Si una coordenada ya está almacenada, se conserva la existente y se cuenta como omitida. No se reemplaza silenciosamente una tesela.

## Límites y seguridad

- Hasta 100000 teselas por paquete.
- Cada imagen puede ocupar hasta 8 MiB; el ZIP comprimido hasta 256 MiB y el contenido extraído hasta 512 MiB.
- Se valida la capa, MIME, extensión, zoom, rango X/Y, duplicados y estructura del manifiesto.
- El paquete no puede especificar URLs, scripts, estilos ni proveedores nuevos: solo introduce blobs de imagen en una capa ya conocida.
- La cartografía y los datos deben haberse obtenido legítimamente. El usuario debe conservar atribución, licencias y términos del proveedor original (por ejemplo, atribución de OpenStreetMap cuando corresponda).

La entrada **Mapas sin conexión** es común al menú de herramientas del mapa; no hay cuatro gestores distintos por módulo. La cartografía base y los datos regionales BRouter son independientes: el primero permite ver el mapa; el segundo permite calcular rutas outdoor donde haya segmentos instalados.

RastroX no descarga regiones ni hace prefetch de teselas. Cuando se muestra el mapa conectado, la capa estándar `tile.openstreetmap.org` solicita únicamente las teselas del área visible; esta excepción está limitada a ese host y a rutas XYZ PNG, y el WebView identifica las solicitudes como RastroX. El permiso Android `INTERNET` también se usa para las consultas online explícitas del planificador, pero no habilita URLs arbitrarias ni sincronización. El servidor estándar de teselas de OpenStreetMap prohíbe la descarga masiva y el uso offline; para un paquete offline debe utilizarse un proveedor que autorice expresamente ese uso o un servidor propio. Consultar la [política oficial de uso de teselas de OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/).

### Límites actuales del gestor

- La caché de teselas se comparte con el renderizador del mapa, pero todavía no existe una pantalla que inventarie paquetes por nombre/región, muestre un polígono exacto de cobertura o permita quitar un paquete individual.
- Las teselas existentes se conservan cuando una importación trae la misma clave de capa/zoom/X/Y; no se reemplazan automáticamente.
- Las regiones BRouter se pueden consultar desde el motor, pero el usuario debe importar el paquete correcto y comenzar/terminar dentro de su cobertura.
- El primer paquete BRouter de Misiones cubre una región limitada y transfronteriza; no representa toda la provincia ni Argentina.


## Paquete regional versionado en el repositorio

El primer paquete de ruteo regional está guardado en `data/offline/brouter/`:

- `rastrox-brouter-misiones.zip`: ZIP que importa Android.
- `rastrox-brouter-pack.json`: manifiesto con fecha de datos, límites y SHA-256 de cada segmento.
- `rastrox-brouter-misiones.zip.sha256`: checksum del ZIP.

El workflow oficial actualiza estos archivos desde los segmentos publicados por BRouter y conserva el ZIP como parte del repositorio. También publica una copia de CI para auditoría. Para evitar aumentar el tamaño de todos los APK, el paquete se mantiene como descarga independiente y se importa manualmente desde **Mapas sin conexión**.

Actualmente no hay en el repositorio otros paquetes raster XYZ/TMS, MBTiles, PMTiles ni DEM regionales listos para instalar. El motor BRouter no reemplaza esa cartografía visual.


## Comprobación de preparación desde una ruta

El planificador de viajes ofrece **Comprobar preparación offline** después de seleccionar una ruta. La revisión local comprueba las teselas existentes para la geometría del track en los niveles 12, 14 y 16 (si la capa los soporta), verifica la voz offline seleccionada y comprueba que el recorrido se haya guardado en Mis recorridos.

La comprobación no descarga teselas ni llama a servicios externos. Si encuentra teselas faltantes, el usuario puede preparar/importar un paquete para la capa indicada y repetir el análisis. Se trata de una verificación del corredor de la ruta, no de un inventario regional completo de todos los paquetes instalados. Tampoco prueba recepción GPS, audio o batería; esos puntos requieren dispositivo físico. Ver `docs/PLAN_VALIDACION_APK_PILOTO.md`.

BRouter sigue siendo independiente. Su presencia se muestra como dato informativo para las actividades outdoor; no se presenta como motor de rutas para automóviles ni como requisito para seguir un track ya guardado.


## Estado disponible desde el menú de mapas

El menú **Mapas sin conexión** consulta el estado local del motor BRouter en Android: versión del motor, perfiles disponibles, segmentos instalados, regiones y fecha de los datos regionales. Esta lectura no calcula rutas ni usa la red. No se debe interpretar la presencia de una región como cobertura para cualquier trayecto; el cálculo debe quedar dentro de sus límites.

La caché visual utiliza el almacenamiento compartido del mapa y no mantiene actualmente un inventario fiable de paquetes o regiones por nombre. Por eso, el menú no declara que una provincia o área esté cubierta basándose en un conteo global. Para un viaje concreto, **Comprobar preparación offline** en el Planificador revisa las teselas disponibles a lo largo del recorrido muestreado y los niveles de zoom compatibles. Esa comprobación tampoco descarga datos ni sustituye una inspección regional completa.
