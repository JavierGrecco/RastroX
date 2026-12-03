# RastroX

Aplicación Android para trekking, senderismo, trail running, ciclismo y actividades outdoor. La base de producto es el proyecto completo Trailence, acompañado por FIT Parser y BRouter como submódulos versionados. Las funciones reutilizadas se ejecutan desde código local y se adaptan mediante personalizaciones determinísticas.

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

El script inicializa los tres submódulos si clonaste RastroX sin `--recurse-submodules`. FIT Parser se importa desde su fuente TypeScript local. BRouter se incorpora como repositorio completo fijado y sus módulos Java runtime se compilan dentro del APK principal; el plugin Capacitor local expone estado, importación de regiones y cálculo offline. No se incluye la aplicación Android separada de BRouter. El paquete regional de Misiones ya está versionado en `data/offline/brouter/rastrox-brouter-misiones.zip`; importalo desde **Mapas sin conexión** para calcular rutas dentro de su cobertura parcial.

## Ejecutar y modificar

Instalá Node.js 24, JDK 21 y Android SDK 36. Luego:

~~~bash
./scripts/rastrox.sh install
./scripts/rastrox.sh test
./scripts/rastrox.sh build-debug
~~~

El comando `test` ejecuta la validación de perfil, TypeScript y suite unitaria de FIT Parser, las pruebas del motor BRouter y las pruebas de la aplicación. Sus dependencias npm se instalan dentro del submódulo solo para desarrollo/pruebas; RastroX sigue importando el código FIT directamente desde ese submódulo y no incluye el paquete npm como dependencia de ejecución.

El APK queda en:

upstream/trailence-front/android/app/build/outputs/apk/debug/app-debug.apk

## Personalizaciones RastroX

Las adaptaciones propias se guardan como parches versionados en patches/trailence/ y se aplican al árbol fuente completo al ejecutar el script. Así el upstream permanece fijado y se pueden revisar, modificar y mantener nuestras diferencias sin volver a implementar las funciones de base.

Primera adaptación:
- Identidad Android RastroX y package ID propio.
- Sesión anónima local como inicio predeterminado en web y Android, sin registro ni autenticación de servidor.
- Sincronización, comprobaciones automáticas de conectividad y descargas remotas en segundo plano desactivadas. Solo hay dos operaciones de red iniciadas explícitamente por el usuario: Planificación de viajes (consultas mediante el plugin nativo) y descarga puntual de modelos de voz desde el catálogo de Ajustes, con verificación de integridad.
- Biblioteca local de destinos independientes de los recorridos: guardar desde el mapa, GPS, coordenadas o enlaces compartidos que incluyan coordenadas.

## Motor de rutas BRouter integrado en Android

El repositorio completo `abrensch/brouter` está fijado a `v1.7.10`, commit `4d2639af77ea5ed9c30d3e400764eb6f9e8522da` (MIT). El APK compila e incluye los cinco módulos Java runtime y registra el plugin Capacitor `RastroxBRouter`; la aplicación Android independiente de BRouter no se incorpora.

El mapa permite importar paquetes regionales `.rd5`, elegir región y perfil, calcular una ruta local y previsualizarla. Se puede guardar en la colección **Mis recorridos** mediante el importador GPX de Trailence, conservando elevación por punto, actividad, perfil, región, fecha OSM y atribución. Los recorridos guardados quedan disponibles para editar y exportar.

El motor no recurre a servicios remotos. El paquete versionado se genera desde segmentos oficiales semanales `W60_S30.rd5` y `W55_S30.rd5`, verificando fecha, tamaños y SHA-256. El ZIP, manifiesto y checksum se conservan en `data/offline/brouter/` y también se publican como artefacto de CI. El paquete no se incrusta en el APK: se importa desde **Mapas sin conexión** para mantener liviana la instalación. La cobertura tiene límites `[-57.5, -28.5, -53.5, -25.5]`; es parcial y debe validarse con rutas reales, especialmente en bordes y accesos brasileños.

## Calidad y preparación del piloto

La revisión contra Android Core App Quality, Google Play, OWASP MASVS y WCAG 2.2 está documentada en `docs/INDUSTRY_LAUNCH_READINESS.md`, con controles aplicados, decisiones de permisos y una matriz de aceptación para el primer dispositivo.

## Apariencia y accesibilidad

Ajustes ofrece cuatro modos visuales: **Claro**, **Intermedio** (paleta cálida de bajo brillo), **Oscuro** y **Sistema** (sigue cambios del dispositivo). Los componentes propios comparten tokens de color y foco con Ionic; los overlays GPS y el panel de navegación se adaptan al tema. La suite automatizada comprueba contrastes WCAG AA para las paletas y colores semánticos. Ver `docs/REVISION_UX_VISUAL.md`.

## Navegación GPS y voces offline

La guía giro a giro en Android usa GPS en primer plano y voces en español latinoamericano. El APK incluye el runtime sherpa-onnx; los modelos de voz se descargan desde **Ajustes → Voz de navegación** y funcionan offline después de instalarse. Daniela (Argentina) es la voz inicial recomendada. La selección se conecta a las instrucciones de BRouter y a la navegación de tracks. Las voces Android que requieren Internet no se consideran aptas para navegación en modo avión. Ver `docs/VOZ_TTS_OFFLINE.md`, `docs/NAVEGACION_GPS_VOZ.md` y `docs/PRUEBA_PILOTO_ANDROID.md`.

## Funciones reutilizadas del upstream

- Grabación GPS y seguimiento de tracks.
- Visualización de mapas guardados en caché e importación de paquetes offline XYZ/TMS desde ZIP. El menú común **Mapas sin conexión** está disponible desde cualquier mapa; separa cartografía base y datos de ruteo regional BRouter. RastroX no descarga mosaicos nuevos.
- Importación GPX, TCX, KML, KMZ y FIT; exportación GPX. FIT conserva segmentos por vuelta, puntos de curso, métricas deportivas y datos de desarrollador.
- Waypoints, edición de recorridos y perfiles de elevación.
- Estadísticas, fotos georreferenciadas, colecciones y búsqueda sobre datos locales.
- Servicio Android para funciones de geolocalización en segundo plano.
- Almacenamiento local para el modo anónimo.
- El APK Android declara `android.permission.INTERNET` para dos operaciones explícitas: consultas del plugin nativo `RastroxTrip` y descarga bajo demanda de modelos del catálogo TTS mediante `RastroXTtsPlugin`. Las voces se verifican con hashes fijados y quedan locales después de la instalación. La capa genérica del WebView (`fetch`/XHR), la sincronización automática y la descarga de teselas siguen bloqueadas. Los paquetes de mapas se preparan offline con `scripts/create-rastrox-map-pack.py` e importan teselas en la caché local.

## Destinos guardados

La sección **Mis destinos** permite guardar puntos en el mapa, usar la posición GPS actual o pegar coordenadas/enlaces que las contengan. Los destinos se pueden listar, editar, borrar y volver a mostrar en el mapa. Se almacenan en una base local separada por perfil anónimo y participan del respaldo local existente. La exportación e importación portable de destinos está disponible mediante archivos GeoJSON estándar. Se pueden transferir entre teléfonos o equipos sin servidor. Los enlaces cortos sin coordenadas embebidas aún deben abrirse para copiar las coordenadas. Ver `docs/DESTINOS_GUARDADOS.md`.

## Ejecución local y consultas online opcionales

RastroX inicia una sesión anónima local tanto en web como en Android. Los recorridos, colecciones, fotos y destinos permanecen en almacenamiento local. Se desactivan las comprobaciones de conectividad, el ping al backend, la sincronización periódica, la importación desde URL, el enriquecimiento remoto automático y la consulta externa de elevaciones.

La capa HTTP genérica, `fetch`/XHR y el cliente HTTP nativo estándar bloquean solicitudes externas; la CSP limita las conexiones del WebView al origen local. Los mapas se muestran desde mosaicos de la caché local y no se descargan automáticamente. GPX/TCX/KML/KMZ/FIT se procesan en el dispositivo.

Hay dos puentes nativos de red opt-in, ambos aislados y con destinos permitidos en código:

1. **Operaciones de viaje y recálculo por calles:** tras una confirmación visible, `RastroxTrip` puede consultar rutas, geocodificación, datos OSM e IA. De forma separada, mientras se navega una ruta activa, el usuario puede habilitar el recálculo online solo por calles y elegir perfil a pie, bicicleta o conducción. Antes de activarlo se explica que la posición puntual y el destino se enviarán a Overpass y OpenRouteService; requiere Internet y una clave ORS configurada. Se valida que la vía mapeada más cercana sea pública y compatible (hasta 15 m), que el fix GPS tenga hasta 15 m de precisión y menos de 45 s, y que todos los waytypes ORS estén permitidos para el perfil. Si una consulta o filtro falla, se conserva la ruta original. No se aplica a actividad GPS libre ni reemplaza BRouter offline; su validación física sigue pendiente. Los proveedores, hosts y rutas HTTP están permitidos en código, con límites de tamaño/tiempo y sin seguir redirecciones. Las claves se cifran con Android Keystore.
2. **Instalación de voces offline:** desde Ajustes → Voz de navegación, el usuario puede descargar un modelo concreto del catálogo. `RastroXTtsPlugin` usa URLs definidas en el código, valida los hashes publicados y almacena los archivos en el espacio privado de la app. No recibe URLs arbitrarias ni descarga voces automáticamente al navegar. Una vez instalado el modelo, la síntesis funciona sin Internet.

El permiso Android `INTERNET` habilita esos dos plugins dedicados; no habilita navegación web genérica, sincronización ni descargas automáticas de mapas. La primera instalación o cambio de una voz requiere conexión; en modo avión, la planificación online y las descargas de voz no estarán disponibles, pero los modelos ya instalados, bibliotecas, recorridos y datos regionales guardados continúan funcionando localmente.

La instalación de herramientas de compilación sigue requiriendo preparar el entorno de desarrollo y sus dependencias; esta restricción se refiere a la ejecución de la aplicación y al procesamiento de datos del usuario. La lista de pruebas funcionales en modo avión está en `docs/VALIDACION_MODO_LOCAL.md`.

## Actividades outdoor y lugares especiales

- Evaluación orientativa de dificultad por actividad usando ascenso, descenso y pendientes (caminata, trekking, running y ciclismo).
- Actividades de kayak, pesca, motociclismo, conducción y 4x4 en el selector.
- Destinos tipados para saltos/cascadas, pesca, accesos náuticos, senderos, miradores y campamentos; los puntos de pesca guardan especies, carnada y condiciones, además de un historial local de visitas y capturas exportable en GeoJSON.
- Importación local de paquetes de mapas raster XYZ/TMS desde ZIP.
- Catálogo inicial de 122 lugares de Misiones: saltos/cascadas, parques y reservas, patrimonio, museos, geología, avistaje de aves, turismo de yerba mate y recreación.
- Biblioteca personal de destinos con filtros por país, provincia, localidad, actividad y categoría; cada ficha conserva fuente, acceso y nivel de verificación. La pantalla separa Explorar del catálogo y Mis lugares; se pueden importar marcadores GeoJSON, KML y waypoints GPX.
- Valoración y reseña privada local de cada destino (1–5); no se copian reseñas ni puntuaciones de Google Maps.
- Importación guiada de recorridos y actividades exportadas por el usuario desde Strava, Komoot, Wikiloc, Garmin y otros GPS (GPX, TCX, KML/KMZ y FIT), con conservación de la autoría/procedencia y de los metadatos efectivamente presentes. Strava OAuth todavía no está implementado; Google My Maps se incorpora mediante marcadores KML y Google Takeout mediante GeoJSON compatible.
- Ubicación de recorridos editable como localidad · provincia · país y buscable desde los filtros existentes de actividad, etiquetas y ubicación. La asignación automática de todas las localidades/provincias atravesadas requiere un paquete futuro de límites administrativos offline.

Documentación:
- `docs/RESUMEN_MEJORAS_PR18.md`: índice consolidado de alcance, mejoras incorporadas, validación y pendientes de esta rama.
- `docs/ANALISIS_DIFICULTAD_Y_ACTIVIDADES.md`
- `docs/CATALOGO_GEOGRAFICO_Y_DESTINOS.md`
- `docs/PLANIFICACION_VIAJES_IA.md`
- `docs/AUDITORIA_PROYECTOS_INCORPORADOS.md`
- `docs/CARTOGRAFIA_ARGENTINA_BRASIL_Y_RUTAS_MISIONES.md`
- `docs/PAQUETES_MAPAS_OFFLINE.md`
- `docs/PRUEBA_PILOTO_ANDROID.md`
- `docs/VOZ_TTS_OFFLINE.md`
- `docs/NAVEGACION_GPS_VOZ.md`
- `docs/INTEGRACIONES_EXTERNAS.md`
- `docs/REVISION_UX_VISUAL.md`
- `docs/INDUSTRY_LAUNCH_READINESS.md`

## Qué desarrollaremos nosotros

Solo las diferencias que no estén suficientemente resueltas por el upstream:
- Resolver enlaces cortos compartidos de mapas que requieran abrir la URL.
- Ampliar la visualización y exportación de métricas deportivas preservadas desde FIT. GPX, TCX, KML, KMZ y FIT se pueden importar desde archivos o ZIP.
- Respaldo portable y restauración de la biblioteca completa.
- Integración opcional con Wear OS y Android Auto cuando no exista ya en el upstream.

## Estructura

- upstream/trailence-front/: aplicación base completa, fijada por submódulo.
- upstream/fit-parser/: parser FIT completo (perfil, decoder, encoder, lector raw, ejemplos, pruebas y documentación), fijado por submódulo.
- upstream/brouter/: motor de rutas offline completo (core, mapaccess, util, expressions, codec, map creator, servidor, perfiles y pruebas), fijado por submódulo.
- patches/trailence/: personalizaciones aplicables al upstream.
- scripts/rastrox.sh: inicialización, dependencias, pruebas y compilación Android.
- app/: prototipo nativo Kotlin anterior; queda archivado como referencia y no es el APK principal.
- docs/: arquitectura, reutilización y manuales de construcción.

## Flujo de ramas

`main` es la única rama permanente. Cada mejora se desarrolla en una rama corta, se valida en un PR y se integra mediante squash. Las ramas fusionadas se limpian automáticamente cuando su SHA no contiene trabajo nuevo. Ver `docs/FLUJO_DE_RAMAS.md`.

## Licencias

Trailence declara Apache-2.0. Se conserva su LICENSE y los avisos del upstream. Los proyectos completos `jimmykane/fit-parser` y `abrensch/brouter` se incorporan como submódulos MIT con sus `LICENSE` originales; ambos avisos se copian a los recursos de la aplicación. Las demás dependencias, los mapas y los datos cartográficos mantienen sus propias licencias y atribuciones. Ver docs/ESTRATEGIA_REUTILIZACION.md.
