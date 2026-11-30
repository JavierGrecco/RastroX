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

Trailence dispone de un modo de prueba anónimo que crea una sesión local y no solicita una cuenta al usuario. El almacenamiento de sus bibliotecas se basa en IndexedDB/local files. El servicio de sincronización de tracks no sincroniza cuentas anónimas con el backend.

RastroX ajusta Android para iniciar automáticamente ese modo local cuando no hay una sesión guardada. Una cuenta registrada no es necesaria para grabar y consultar recorridos locales.

Los mapas offline se descargan previamente por regiones y se guardan en caché local. La descarga inicial requiere conexión y utiliza los proveedores y condiciones de mapa configurados por el upstream. La visualización de zonas previamente descargadas debe funcionar sin red y será parte obligatoria de nuestras pruebas de modo avión.

No incorporamos trailence-back, PostgreSQL, Docker ni otro backend propio a la primera versión. La lectura de GPX/TCX/KML/KMZ/FIT, la conversión entre formatos y el almacenamiento de datos se ejecutan localmente. Los mapas offline deben descargarse previamente; la cartografía nueva, geocodificación y recursos externos siguen dependiendo de sus proveedores y no forman parte del flujo local de importación.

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
