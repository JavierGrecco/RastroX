# RastroX

Aplicación Android para trekking, senderismo, trail running, ciclismo y actividades outdoor. La base de producto es el proyecto completo Trailence, acompañado por el proyecto completo FIT Parser como submódulos versionados. Las funciones reutilizadas se ejecutan desde código local y se adaptan mediante personalizaciones determinísticas.

## El proyecto completo está integrado

El código fuente íntegro de la aplicación base se encuentra en:

upstream/trailence-front/

Se fija Trailence v2.3.3, commit ca67c521de2914621f392951598c6a471ecf99e3. No es una referencia a una página ni una biblioteca aislada: contiene la aplicación Ionic/Angular, proyecto Android/Capacitor, código Java nativo, servicios GPS, mapas, recursos, pruebas, scripts y configuración de compilación.

Para descargarlo junto al repositorio:

~~~bash
git clone --recurse-submodules https://github.com/JavierGrecco/RastroX.git
cd RastroX
./scripts/rastrox.sh bootstrap
~~~

El script inicializa ambos submódulos si clonaste RastroX sin `--recurse-submodules`. El parser FIT se importa desde su fuente TypeScript local; no existe una dependencia npm de FIT ni una llamada a un servidor durante la importación.

## Ejecutar y modificar

Instalá Node.js 24, JDK 21 y Android SDK 36. Luego:

~~~bash
./scripts/rastrox.sh install
./scripts/rastrox.sh test
./scripts/rastrox.sh build-debug
~~~

El APK queda en:

upstream/trailence-front/android/app/build/outputs/apk/debug/app-debug.apk

## Personalizaciones RastroX

Las adaptaciones propias se guardan como parches versionados en patches/trailence/ y se aplican al árbol fuente completo al ejecutar el script. Así el upstream permanece fijado y se pueden revisar, modificar y mantener nuestras diferencias sin volver a implementar las funciones de base.

Primera adaptación:
- Identidad Android RastroX y package ID propio.
- Modo local anónimo como inicio predeterminado en la app Android, sin formulario de registro.
- Conservación del inicio de sesión normal en la aplicación web del upstream.
- Biblioteca local de destinos independientes de los recorridos: guardar desde el mapa, GPS, coordenadas o enlaces compartidos que incluyan coordenadas.

## Funciones reutilizadas del upstream

- Grabación GPS y seguimiento de tracks.
- Mapas offline mediante descarga previa de regiones y caché local.
- Importación GPX, TCX, KML, KMZ y FIT; exportación GPX. FIT conserva segmentos por vuelta, puntos de curso, métricas deportivas y datos de desarrollador.
- Waypoints, edición de recorridos y perfiles de elevación.
- Estadísticas, fotos georreferenciadas, colecciones y búsqueda.
- Servicio Android para funciones de geolocalización en segundo plano.
- Almacenamiento local para el modo anónimo.

## Destinos guardados

La sección **Mis destinos** permite guardar puntos en el mapa, usar la posición GPS actual o pegar coordenadas/enlaces que las contengan. Los destinos se pueden listar, editar, borrar y volver a mostrar en el mapa. Se almacenan en una base local separada por perfil anónimo y participan del respaldo local existente. La exportación e importación portable de destinos está disponible mediante archivos GeoJSON estándar. Se pueden transferir entre teléfonos o equipos sin servidor. Los enlaces cortos sin coordenadas embebidas aún deben abrirse para copiar las coordenadas. Ver `docs/DESTINOS_GUARDADOS.md`.

## Objetivo sin servidor propio

RastroX inicia por defecto una sesión local anónima en Android. En ese modo la aplicación guarda sus datos localmente y no sincroniza los tracks con el backend de Trailence. No desplegamos trailence-back ni mantenemos un servidor propio.

Algunas funciones online (por ejemplo, descargar mapas, geocodificación o recursos externos) siguen necesitando conexión con sus proveedores. Los mapas previamente descargados y los datos locales se utilizan offline.

## Qué desarrollaremos nosotros

Solo las diferencias que no estén suficientemente resueltas por el upstream:
- Resolver enlaces cortos compartidos de mapas que requieran abrir la URL.
- Ampliar la preservación de datos deportivos (frecuencia cardíaca, cadencia y potencia) y la exportación a formatos de intercambio. GPX, TCX, KML, KMZ y FIT ya se pueden importar desde archivos o ZIP.
- Respaldo portable y restauración de la biblioteca completa.
- Integración opcional con Wear OS y Android Auto cuando no exista ya en el upstream.

## Estructura

- upstream/trailence-front/: aplicación base completa, fijada por submódulo.
- upstream/fit-parser/: parser FIT completo (perfil, decoder, encoder, lector raw, ejemplos, pruebas y documentación), fijado por submódulo.
- patches/trailence/: personalizaciones aplicables al upstream.
- scripts/rastrox.sh: inicialización, dependencias, pruebas y compilación Android.
- app/: prototipo nativo Kotlin anterior; queda archivado como referencia y no es el APK principal.
- docs/: arquitectura, reutilización y manuales de construcción.

## Flujo de ramas

`main` es la única rama permanente. Cada mejora se desarrolla en una rama corta, se valida en un PR y se integra mediante squash. Las ramas fusionadas se limpian automáticamente cuando su SHA no contiene trabajo nuevo. Ver `docs/FLUJO_DE_RAMAS.md`.

## Licencias

Trailence declara Apache-2.0. Se conserva su LICENSE y los avisos del upstream. El proyecto completo `jimmykane/fit-parser` se incorpora como submódulo MIT con su `LICENSE` original; el aviso también se copia a los recursos de la aplicación. Las demás dependencias, los mapas y los datos cartográficos mantienen sus propias licencias y atribuciones. Ver docs/ESTRATEGIA_REUTILIZACION.md.
