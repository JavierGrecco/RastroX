# Identidad visual de RastroX

## Concepto

RastroX expresa el recorrido outdoor como una combinación de **terreno, orientación y memoria del camino**.

- Las curvas topográficas representan el terreno y la exploración.
- La brújula comunica orientación y autonomía.
- La traza cálida representa el camino recorrido o planificado.
- Los puntos marcan inicio, destino y lugares que vale la pena recordar.

El símbolo no depende de un deporte concreto: debe funcionar para trekking, caminata, running, bicicleta, kayak y viajes.

## Paleta

| Token | Hex | Uso |
|---|---|---|
| Bosque profundo | `#183F2C` | Marca, títulos y superficies principales |
| Bosque nocturno | `#102D22` | Fondos oscuros y portada |
| Verde sendero | `#64866A` | Acentos secundarios |
| Verde niebla | `#B9C8B5` | Curvas y fondos suaves |
| Arena | `#E8D0AA` | Traza principal y contraste cálido |
| Terracota | `#C9784D` | Destino y punto de orientación |
| Papel de mapa | `#F6F3EB` | Superficies claras |
| Grafito natural | `#25342B` | Texto principal |

Los estados funcionales (correcto, aviso, error, desconocido) deben usar colores semánticos separados de la paleta de marca.

## Archivos maestros

- `logo-horizontal.svg`: marca para README y documentación.
- `mark.svg`: símbolo cuadrado para iconos y recursos de la aplicación.
- `cover.svg`: composición horizontal para portada y presentación.
- `logo-mono-light.svg`: versión clara para fondos oscuros.

SVG es el origen vectorial. Exportar los tamaños raster desde los SVG maestros; no escalar un PNG pequeño para crear nuevas variantes.

## Uso y proporciones

- Usar `logo-horizontal.svg` en documentación y presentaciones claras.
- Usar `logo-mono-light.svg` sobre fondos oscuros.
- Usar solo `mark.svg` en espacios pequeños (menos de 180 px de ancho).
- Mantener el espacio de protección alrededor del símbolo.
- No deformar, inclinar, aplicar sombras externas ni cambiar los colores de los nodos.
- No utilizar el símbolo sobre fotografías con contraste insuficiente.

## Voz y lenguaje visual

La comunicación debe ser cálida, directa y práctica: explorar, preparar, navegar, registrar y volver a encontrar el camino. Evitar promesas absolutas de cobertura, seguridad o disponibilidad offline. La interfaz siempre debe diferenciar los recursos locales instalados de las consultas online.
