# Estrategia de reutilización y arquitectura base

## Decisión

La aplicación completa de Trailence pasa a ser la base funcional prioritaria de RastroX.

- Proyecto: https://github.com/trailence/trailence-front
- Submódulo: `upstream/trailence-front`
- Commit fijado: `ca67c521de2914621f392951598c6a471ecf99e3`
- Versión upstream del commit: 2.3.3
- Licencia declarada por el proyecto: Apache-2.0

Se fija el commit, no una rama flotante. Esto permite reproducir builds y actualizar el upstream de forma deliberada después de revisar cambios, API y licencias.

## Por qué Trailence

El upstream ya implementa gran parte de lo que necesita RastroX:
- Aplicación Android basada en Ionic, Angular y Capacitor.
- Grabación GPS y seguimiento de un track existente.
- Estadísticas de distancia, elevación y tiempo restante.
- Mapas offline y rotación del mapa.
- Importación y exportación GPX.
- Waypoints, perfiles de elevación y editor de tracks.
- Fotos georreferenciadas.
- Colecciones, etiquetas, búsqueda y filtros.
- Compartir rutas y seguimiento de grupos.
- Android foreground geolocation service.

Fuentes funcionales:
- https://trailence.org/en/home
- https://help.trailence.org/en/create/record.html
- https://github.com/trailence/trailence-front

## Qué dejamos de reimplementar

No vamos a mantener dos implementaciones paralelas de:
- Grabación GPS.
- Importación y exportación GPX.
- Visualización de tracks.
- Perfiles de elevación.
- Waypoints.
- Colecciones y biblioteca de rutas.
- Mapas offline.
- Seguimiento de un track.

El código de `app/` en la raíz de RastroX se conserva como prototipo de investigación y pruebas puntuales; no será el producto principal salvo que una pieza concreta resulte mejor que la implementación upstream.

## Qué sí desarrollaremos en RastroX

Solo diferencias o integraciones que el upstream no cubra suficientemente:
1. Biblioteca personal unificada para rutas de Wikiloc, Garmin, Komoot y archivos GPS estándar.
2. Guardado de destinos desde enlaces compartidos de Google Maps, geo: y coordenadas manuales.
3. Exportación/restauración portable completa bajo control del usuario.
4. Modo estrictamente local: sin registro, sin backend propio y sin funciones remotas obligatorias.
5. Integración opcional con servicios o motores de navegación complementarios cuando exista una carencia demostrada.
6. Wear OS y Android Auto si el upstream no ofrece una solución adecuada.

## Política de integración

Antes de crear una función nueva:
1. Buscar en Trailence y sus dependencias si ya existe.
2. Si existe, configurarla o ampliarla directamente en el upstream.
3. Si hay un proyecto especializado con una función completa, evaluarlo como submódulo o dependencia en lugar de reescribirlo.
4. Escribir código propio solo para una brecha concreta y probada.
5. Mantener un inventario de licencias, atribuciones, versión upstream y modificaciones RastroX.

## Offline y servicios remotos

Trailence anuncia uso sin cuenta y mapas offline, y permite seguir/grabar tracks. Sin embargo, su distribución también declara algunas dependencias de servicios remotos para funciones como compartir, sincronización y datos online. RastroX deberá probar las funciones esenciales en modo avión y desactivar u ocultar las que requieran servidor cuando no sean necesarias.

No incorporamos `trailence-back`: no vamos a desplegar ni mantener su backend para el uso personal local. La sincronización web, los grupos en vivo y las funciones comunitarias quedan opcionales y no son requisito de la primera versión RastroX.

## Build inicial del upstream

El upstream usa Node/npm, Angular, Ionic y Capacitor 8 y contiene el proyecto Android en `android/`. Su `package.json` declara `npm ci`, `ng build` y scripts para sincronizar Android por entorno. Antes de personalizar el identificador de paquete o el nombre de la app, primero se compilará intacto el upstream fijado para verificar que el entorno lo reproduce.

## Licencias y marca

La licencia del código de Trailence es Apache-2.0. Deben conservarse LICENSE, avisos de copyright y NOTICE cuando corresponda. La licencia Apache no concede el uso de la marca registrada Trailence; RastroX mantendrá su propia identidad. Las dependencias npm, los datos de mapas y los proveedores cartográficos tienen licencias independientes.

No se importan automáticamente datos ni rutas privadas de terceros. La compatibilidad con Wikiloc y otras plataformas se implementará mediante GPX/TCX/KML/KMZ/FIT exportados legítimamente por el usuario.
