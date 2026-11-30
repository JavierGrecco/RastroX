# Arquitectura y política de reutilización de RastroX

## Regla principal

RastroX integra proyectos completos y maduros. No copiamos una función aislada para reconstruir un producto paralelo cuando ya existe una aplicación probada que hace lo que necesitamos.

El orden de decisión es:
1. Incorporar el proyecto completo.
2. Ejecutarlo dentro de nuestro flujo de compilación.
3. Configurarlo para RastroX.
4. Modificar sus módulos mediante parches versionados.
5. Crear código nuevo solamente para una brecha concreta demostrada.

## Base principal

- Proyecto: https://github.com/trailence/trailence-front
- Ruta local: upstream/trailence-front/
- Versión fijada: v2.3.3
- Commit fijado: ca67c521de2914621f392951598c6a471ecf99e3
- Licencia upstream: Apache-2.0

El upstream contiene el proyecto Ionic/Angular, Android/Capacitor, código nativo, recursos, servicios GPS, grabación, mapas offline, importación GPX, estadísticas, perfiles de elevación, waypoints, edición, fotos, colecciones, pruebas y scripts de build.

## Parser de actividades FIT

- Proyecto completo: https://github.com/jimmykane/fit-parser
- Ruta local: `upstream/fit-parser/`
- Commit fijado: `5c3f60d87b24ef2978daa888c8632b9f6ff5f9b8`
- Licencia: MIT, conservada en el submódulo y en los recursos legales de la aplicación.

Se incorpora el repositorio completo, no un paquete npm aislado: parser, perfil estático de mensajes/campos, tablas de enumeraciones, decoder, encoder, lector raw estricto, generación de tipos, documentación, ejemplos y suite de pruebas. RastroX importa el código fuente local desde el submódulo. La adaptación mantenida por RastroX limita la entrada a `ArrayBuffer` y usa `TextDecoder`, de modo que el código de navegador no necesita la dependencia Node `buffer`.

Para importar FIT se aprovechan el perfil de fabricantes/deportes, sesiones, vueltas, registros, zonas, splits, campos de desarrollador y mensajes sin mapear. Las métricas deportivas se guardan en el modelo local de puntos y los resúmenes de actividad en el recorrido; las extensiones RastroX las preservan al exportar/reimportar GPX. El procesamiento de FIT no envía contenido ni metadatos a ningún servidor.

## Motor de rutas BRouter

- Proyecto: https://github.com/abrensch/brouter
- Ruta local: `upstream/brouter/`
- Versión fijada: `v1.7.10`
- Commit: `4d2639af77ea5ed9c30d3e400764eb6f9e8522da`
- Licencia: MIT; el aviso original se conserva y se instala también en los recursos legales de la app.

Se mantiene el repositorio íntegro como submódulo, incluidos los módulos runtime Java, herramientas de creación de segmentos, servidor, app Android upstream, perfiles, documentación y pruebas. La CI ejecuta su suite Java con el Gradle Wrapper propio de BRouter. No se incorpora la aplicación Android independiente ni se modifica el wrapper Gradle que compila Trailence.

Los módulos necesarios para el motor embebido son `brouter-core`, `brouter-mapaccess`, `brouter-util`, `brouter-expressions` y `brouter-codec`. `brouter-map-creator` se reserva para preparar los segmentos `.rd5` fuera del teléfono. BRouter no se considera una función visible del APK hasta que exista un plugin Capacitor local, perfiles RastroX, datos regionales y pruebas de rutas reales.

## Cómo se integra el código completo

La integración disponible de GitHub permite administrar el puntero Git del upstream y mantener una copia completa y reproducible al inicializar submódulos recursivamente. No permite importar árboles Git/blob de un repositorio ajeno directamente a nuestro objeto Git: GitHub rechaza esos objetos como blobs no válidos. Por eso usamos el mecanismo Git estándar de submódulos en vez de simular una copia incompleta de cientos de archivos y recursos.

A efectos de ejecución, el código completo queda disponible en upstream/trailence-front/ tras git clone --recurse-submodules o ./scripts/rastrox.sh bootstrap.

## Cómo hacemos nuestras modificaciones

Las diferencias propias se guardan como parches Git bajo patches/trailence/. El script:
- Verifica el commit upstream esperado.
- Inicializa el submódulo.
- Comprueba cada parche.
- Aplica parches que todavía no estén aplicados.
- Se detiene ante conflictos para evitar cambios silenciosos.

Esto mantiene la versión base fija y nuestras modificaciones dentro del repositorio RastroX. Si un cambio se vuelve grande, puede convertirse luego en un fork de upstream bajo nuestra propiedad.

## Offline y ausencia de servidor propio

Trailence dispone de un modo anónimo local. RastroX lo inicia automáticamente en web y Android cuando no existe una sesión local guardada. La biblioteca se guarda en IndexedDB/archivos locales y no requiere una cuenta para grabar, importar o consultar recorridos.

RastroX desactiva el ping de conectividad, el acceso al backend, la sincronización periódica y manual, la importación por URL y el enriquecimiento posterior de metadatos/elevaciones. El cliente HTTP web y nativo rechaza solicitudes de red, `fetch` solo permite recursos locales, y una política CSP limita conexiones, imágenes, fuentes y otros recursos al origen local.

Los mapas solo se muestran desde mosaicos ya presentes en la caché local. La descarga de regiones o mosaicos nuevos está deshabilitada en la aplicación. El almacenamiento de tracks, fotografías, colecciones y destinos, junto con la lectura y conversión GPX/TCX/KML/KMZ/FIT, se realiza localmente.

No incorporamos trailence-back, PostgreSQL, Docker ni otro backend propio. La ejecución normal de RastroX no depende de un servidor ni consulta proveedores externos. La preparación inicial del entorno de desarrollo y la instalación de las herramientas de compilación son tareas de construcción, no llamadas realizadas por la aplicación al procesar datos.

## Paquetes de mapas offline

RastroX importa ZIPs XYZ/TMS locales con manifiesto y los guarda en el blob store de `OfflineMapService`; no se introduce un motor de mapas paralelo ni un endpoint. El generador `scripts/create-rastrox-map-pack.py` crea el formato desde un directorio local de teselas. La importación valida capa, MIME, zoom, coordenadas, duplicados y tamaños, y omite las teselas que ya están almacenadas.

## Dificultad por actividad y destinos

Trailence ya aporta distancia, ascenso/descenso, elevación por punto y estadísticas de caminos. RastroX añade una primera estimación local para senderismo, caminata, running, ciclismo de ruta/gravel y MTB. Es orientativa, muestra si faltan datos y no se presenta como evaluación de seguridad.

Se agregan modalidades de pesca/kayak y motorizadas. Estas no reciben aún una nota automática: el vehículo exige datos de superficie, smoothness, tracktype y obstáculos; el agua exige caudal, rápidos, profundidad y restricciones. La libreta de destinos almacena tipos de lugares y notas privadas de pesca con GeoJSON portable.

## Componentes que no reimplementaremos

- Grabación GPS.
- Seguimiento de una ruta existente.
- Almacenamiento de track y segmentos.
- Mapas y caché offline.
- Importación/exportación GPX.
- Waypoints y editor de recorridos.
- Estadísticas y perfiles de elevación.
- Colecciones de recorridos y fotos georreferenciadas.

## Diferenciación RastroX

Desarrollaremos principalmente:
- Importador universal para archivos exportados legítimamente desde Wikiloc y apps compatibles.
- Destinos desde Google Maps Share, URI geo: y coordenadas GPS.
- Biblioteca local unificada de ubicaciones y recorridos.
- Copias de seguridad/restauración portables sin servicios propios.
- Ajustes outdoor y perfiles orientados a trekking/ciclismo cuando el upstream no tenga lo requerido.
- Integraciones Wear OS y Android Auto después de comprobar la arquitectura y compatibilidad disponibles.

## Actualizar upstream

No se cambia el puntero de submódulo automáticamente. Para actualizar:
1. Revisar cambios y licencias del nuevo upstream.
2. Cambiar el commit fijado en una rama aparte.
3. Aplicar los parches y resolver los conflictos.
4. Ejecutar pruebas web y compilación APK.
5. Probar modo avión, grabación con pantalla apagada e importación/exportación GPX.
6. Documentar cambios incompatibles antes de aprobar la actualización.

## Licencias y marcas

El código upstream declara Apache-2.0. Se preservan LICENSE, avisos y copyright. La licencia del código no transfiere derechos de marca sobre Trailence. RastroX usa nombre, package ID e identidad propios. Datos de OpenStreetMap, teselas, plugins y dependencias tienen términos independientes que también se deben respetar.
