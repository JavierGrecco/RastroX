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

1. Abrir el mapa.
2. Pulsar **Importar mapa offline** (icono de carpeta).
3. Seleccionar el ZIP desde el almacenamiento local.
4. Esperar la notificación con la cantidad importada y la cantidad que ya existía.

Las teselas se guardan en la base local de mapas de Trailence, bajo la misma clave de capa/zoom/X/Y que usa el renderizador. Si una coordenada ya está almacenada, se conserva la existente y se cuenta como omitida. No se reemplaza silenciosamente una tesela.

## Límites y seguridad

- Hasta 100000 teselas por paquete.
- Cada imagen puede ocupar hasta 8 MiB; el ZIP comprimido hasta 256 MiB y el contenido extraído hasta 512 MiB.
- Se valida la capa, MIME, extensión, zoom, rango X/Y, duplicados y estructura del manifiesto.
- El paquete no puede especificar URLs, scripts, estilos ni proveedores nuevos: solo introduce blobs de imagen en una capa ya conocida.
- La cartografía y los datos deben haberse obtenido legítimamente. El usuario debe conservar atribución, licencias y términos del proveedor original (por ejemplo, atribución de OpenStreetMap cuando corresponda).

El paquete se importa y queda disponible offline. RastroX no descarga teselas nuevas y el APK no declara el permiso Android `INTERNET`.
