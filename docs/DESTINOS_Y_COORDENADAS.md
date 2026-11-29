# Destinos y ubicaciones compartidas

## Almacenamiento local

Las ubicaciones personales se guardan en una base SQLite privada de la aplicación:
- Nombre
- Latitud y longitud
- Notas
- Categoría
- Fuente
- Fecha de creación

La aplicación permite ingresar coordenadas manualmente, consultar la biblioteca, abrir un destino en un mapa offline y eliminar una ubicación.

No requiere cuenta, internet ni servidor propio. Al estar en almacenamiento privado, los datos aún deben exportarse antes de desinstalar la app o cambiar de teléfono. La copia de seguridad/restauración integrada está pendiente.

## Compartir desde otras aplicaciones

RastroX declara receptores Android para:
- Intent ACTION_SEND con text/plain.
- Intent ACTION_VIEW con esquema geo:.

El parser reconoce coordenadas en formatos geo:, Google Maps con @lat,lon, fragmentos !3dLAT!4dLON, q/query/ll/center/destination=lat,lon y lat/lon explícitos.

Cuando encuentra coordenadas, abre un diálogo para nombrar y guardar el lugar.

## Límites

- Los enlaces cortos maps.app.goo.gl normalmente no contienen coordenadas en su texto visible. RastroX no los resuelve todavía y pide compartir un pin con coordenadas o ingresarlas manualmente.
- Una dirección de texto como "Camping X, Oberá" requiere geocodificación; eso no está implementado offline en esta fase.
- Guardar un destino coloca un marcador en el mapa. La navegación A→B hacia el destino, usando BRouter y un perfil de trekking/bicicleta, será una fase posterior.

## Guardar posición actual

Desde el visor de mapas, cuando hay una posición GPS disponible, se habilita "Guardar mi ubicación". El usuario puede asignar un nombre y guardar latitud, longitud y precisión indicada por el receptor como un destino local. Se almacena en la misma biblioteca SQLite y forma parte del respaldo ZIP de destinos.
