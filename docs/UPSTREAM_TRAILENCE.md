# Integración del upstream Trailence

## Código completo

El proyecto de base se descarga en upstream/trailence-front/ como un submódulo Git fijado al commit ca67c521de2914621f392951598c6a471ecf99e3 (versión 2.3.3).

Contiene toda la aplicación Angular/Ionic, proyecto Android con Capacitor, clases Java nativas, servicios GPS, mapas, recursos, pruebas y scripts de compilación. No se ha reducido a una dependencia binaria.

Para inicializar:

~~~bash
git submodule update --init --recursive
./scripts/rastrox.sh bootstrap
~~~

## Identidad y modo local

Los parches en patches/trailence/0001-rastrox-brand-local-mode.patch:
- Cambian la identidad de Android a RastroX y el package ID a org.rastrox.app.
- Cambian la marca en la pantalla de inicio y el encabezado principal.
- En Android, si no existe sesión guardada, inician el modo anónimo local de Trailence.
- Preservan el inicio de sesión normal para la versión web del upstream.

El identificador de usuario local no es una cuenta ni un correo real; solo sirve como clave interna del almacenamiento local.

## Funciones heredadas

Trailence contiene un grabador de rutas que guarda la sesión mientras se está grabando, pausa/reanuda, maneja segmentos y permite seguir un track existente. También dispone de:
- Biblioteca de tracks/trails y colecciones.
- Mapas offline almacenados en caché local.
- GPX y edición de recorridos.
- Waypoints y perfil de elevación.
- Fotos georreferenciadas.

Por eso el prototipo Kotlin en la raíz no es el producto principal ni debe duplicarse con otro grabador.

## Modo sin cuenta y sin backend propio

El modo anónimo construye una sesión local sin llamar al endpoint de login. Las rutas se almacenan en bases locales del navegador/WebView. El sincronizador del upstream omite la sincronización con servidor para usuarios anónimos.

El backend Trailence no se incluye ni se despliega. Funciones como publicar o sincronizar contenido entre dispositivos no forman parte del alcance local.

## Mapas offline

La aplicación descarga previamente regiones de las capas de mapa disponibles y mantiene sus teselas en la base local. Una descarga inicial requiere Internet. Las regiones ya descargadas se pueden mostrar después sin conexión. Debemos probar esto en modo avión en dispositivo real y documentar el origen y atribución de cada capa.

## Compilación

Requisitos comprobados en upstream:
- Node.js 24.
- JDK 21.
- Android SDK 36.
- Gradle Wrapper incluido en el proyecto upstream.

Comandos:

~~~bash
./scripts/rastrox.sh install
./scripts/rastrox.sh test
./scripts/rastrox.sh build-debug
~~~

El script usa el flavor F-Droid como base de compilación abierta y sustituye la identidad del paquete por RastroX.

## Modificaciones

Las personalizaciones de RastroX deben quedar en parches versionados en el repositorio raíz y aplicarse con ./scripts/rastrox.sh bootstrap. Si el upstream requiere cambios masivos, evaluaremos crear un fork propio para administrarlo como primer repositorio.
