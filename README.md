<div align="center">
  <img src="assets/brand/logo-horizontal.svg" width="720" alt="RastroX — Exploración, rutas y GPS">
  <p><strong>Explorá. Planificá. Registrá cada camino.</strong></p>
  <p>Tu espacio outdoor para descubrir lugares, preparar recorridos y guardar cada salida. Diseñado para acompañarte también cuando te alejás de la señal.</p>
  <img src="assets/brand/cover.svg" width="100%" alt="Portada RastroX: paisaje topográfico, brújula y una ruta que atraviesa el terreno">
  <p>
    <a href="https://github.com/JavierGrecco/RastroX/actions/workflows/android-ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/JavierGrecco/RastroX/android-ci.yml?branch=main&style=for-the-badge&label=RastroX%20Android&logo=github&logoColor=white" alt="RastroX Android CI"></a>
    <img src="https://img.shields.io/badge/Android-aplicaci%C3%B3n-3D7651?style=for-the-badge&logo=android&logoColor=white" alt="Aplicación Android">
    <img src="https://img.shields.io/badge/Local--first-datos%20en%20tu%20dispositivo-244B35?style=for-the-badge" alt="Datos locales">
    <img src="https://img.shields.io/badge/GPS-rutas%20y%20tracks-BB7651?style=for-the-badge" alt="GPS y recorridos">
    <img src="https://img.shields.io/badge/Offline-recursos%20preparados-718A68?style=for-the-badge" alt="Preparación offline">
  </p>
  <p>
    <a href="#primeros-pasos">Empezar</a> ·
    <a href="#modulos-del-producto">Conocer los módulos</a> ·
    <a href="#preparar-una-salida-sin-conexion">Modo offline</a> ·
    <a href="docs/PRUEBA_PILOTO_ANDROID.md">Prueba de campo</a>
  </p>
</div>

---

## 📋 Contenido

- [Descargas de prueba](#descargas-de-prueba)
- [Identidad visual](#identidad-visual)
- [Qué es RastroX](#que-es-rastrox)
- [Funciones principales](#funciones-principales)
- [Preparar una salida sin conexión](#preparar-una-salida-sin-conexion)
- [Primeros pasos](#primeros-pasos)
- [Recorridos y formatos compatibles](#recorridos-y-formatos-compatibles)
- [Privacidad y conexiones](#privacidad-y-conexiones)
- [Ejecutar desde el código fuente](#ejecutar-desde-el-codigo-fuente)
- [Arquitectura del proyecto](#arquitectura-del-proyecto)
- [Calidad y estado del piloto](#calidad-y-estado-del-piloto)
- [Documentación](#documentacion)
- [Licencias](#licencias)

---

<a id="identidad-visual"></a>
## 🎨 Identidad visual

El lenguaje visual de RastroX toma referencias de la cartografía topográfica y la orientación en terreno. El símbolo reúne curvas de nivel, una brújula y el trazo de una ruta.

La paleta, las variantes del logotipo y las pautas de aplicación están reunidas en la [guía de identidad](assets/brand/BRAND.md).

**Recursos:** [logotipo horizontal](assets/brand/logo-horizontal.svg) · [símbolo](assets/brand/mark.svg) · [portada](assets/brand/cover.svg).

<a id="descargas-de-prueba"></a>
## ⬇️ Descargas de prueba

**Último APK debug verificado — 3 de diciembre de 2026**

- **[Descargar RastroX-debug.apk desde GitHub Actions](https://github.com/JavierGrecco/RastroX/actions/runs/47229046867/artifacts/15785092755)** · [ver ejecución #591](https://github.com/JavierGrecco/RastroX/actions/runs/47229046867).
- Rama: `main` · commit de código incluido: `47253f3ae0744ac0746bc037cfdc04930460e40b`.
- Tamaño: **119.840.086 bytes** (aprox. 114,3 MiB).
- SHA-256: `19cd1d4ff4d34f7bd74028953a23866c82c121ca728e36dfb8b96df2303d7373`.
- El artefacto de GitHub Actions vence el **2 de enero de 2027**.

Este archivo es una compilación **debug** para instalación y prueba controlada. No es una versión estable, no es una publicación de GitHub Releases y no está firmada con una clave de distribución. No la presentes como versión de producción ni como APK de Google Play.

Para obtener una compilación posterior, abrí [GitHub Actions · RastroX Android](https://github.com/JavierGrecco/RastroX/actions/workflows/android-ci.yml), elegí una ejecución exitosa de `main` y descargá su artefacto `RastroX-debug-`. Comprobá siempre el commit y el SHA-256: los artefactos de Actions caducan y un APK anterior puede no incluir cambios recientes.

---

<a id="que-es-rastrox"></a>
## 🧭 Qué es RastroX

RastroX reúne en una sola aplicación la preparación de salidas, el descubrimiento de lugares, la grabación GPS y la administración de recorridos. Está pensada para actividades al aire libre y para quienes quieren conservar sus datos en el dispositivo, sin depender de una cuenta ni de una sincronización permanente.

La aplicación inicia un espacio anónimo local. Podés explorar el catálogo, guardar destinos, importar recorridos y registrar actividades sin crear una cuenta.

El proyecto integra la aplicación completa [Trailence](https://github.com/trailence/trailence-front) y suma adaptaciones propias para RastroX: identidad outdoor, biblioteca local de destinos, navegación con voz en español latinoamericano, motor BRouter regional y herramientas de preparación offline.

---

<a id="funciones-principales"></a>
## ✨ Funciones principales

### 🗺️ Explorar y planificar

- Explorar lugares de interés, naturaleza y actividades: saltos y cascadas, parques, reservas, miradores, campings, pesca, accesos náuticos y patrimonio.
- Consultar un catálogo geográfico inicial de **122 lugares de Misiones**.
- Buscar y filtrar destinos por ubicación, actividad y categoría.
- Preparar viajes, comparar alternativas y organizar paradas. Las consultas a proveedores externos se realizan únicamente cuando el usuario inicia la operación y acepta la confirmación correspondiente.
- Estimar de forma orientativa la dificultad de recorridos de caminata, trekking, running y ciclismo a partir de distancia, desnivel y pendientes. No es una evaluación de seguridad del terreno.

### 🧭 Registrar y navegar con GPS

- Grabar actividades y seguir recorridos con el GPS del teléfono.
- Pausar, reanudar y finalizar una grabación; revisar el recorrido guardado y sus estadísticas.
- Navegar sobre un track con guía giro a giro y voz en español latinoamericano.
- Usar un servicio Android en primer plano para mantener el seguimiento al cambiar de pantalla o apagar el display, con la notificación persistente del sistema.
- Consultar distancia, tiempo, velocidad, desnivel y métricas disponibles en el track.
- Seguir una ruta ya cargada sin conexión: el progreso y las alertas se calculan localmente. La calidad de la recepción GPS depende del dispositivo y del entorno.

La guía sobre un track no convierte a RastroX en un navegador vehicular completo. El recálculo por calles es una función separada, online y opcional: requiere habilitarlo durante la navegación, configurar una clave de OpenRouteService y compartir la posición puntual con los proveedores indicados. Tiene controles para conservar la ruta original si la verificación falla, pero su comportamiento con GPS real todavía debe validarse en campo. No ofrece indicaciones de carriles, semáforos ni nombres de calles que no estén presentes en los datos de ruta.

### 📍 Guardar destinos y lugares

- Guardar una posición desde el mapa, el GPS actual o coordenadas ingresadas manualmente.
- Pegar coordenadas, URI geo: o enlaces que incluyan coordenadas.
- Editar, clasificar, valorar y agregar notas privadas a tus destinos.
- Importar y exportar destinos como GeoJSON para transferirlos entre dispositivos.
- Mantener la biblioteca de lugares separada de los tracks y waypoints de cada recorrido.

### 🥾 Actividades y biblioteca personal

- Gestionar recorridos de senderismo, trekking, trail running, caminata, ciclismo de ruta, gravel, MTB, kayak y otras modalidades disponibles.
- Importar tracks y actividades de otros GPS desde archivos exportados por sus aplicaciones.
- Consultar colecciones, fotografías georreferenciadas, waypoints y perfiles de elevación.
- Mantener los recorridos, destinos y colecciones en el almacenamiento local.

### 🎨 Interfaz y accesibilidad

- Cuatro modos de apariencia: **Claro**, **Intermedio**, **Oscuro** y **Sistema**.
- Componentes adaptados a pantallas compactas y grandes.
- Estados de foco visibles, controles táctiles y compatibilidad con la preferencia de movimiento reducido.
- Una portada orientada a las tres tareas principales: planificar, descubrir y registrar.

---

<a id="modulos-del-producto"></a>
## 🧭 Módulos del producto

RastroX se organiza alrededor del ciclo de una salida: **descubrir un destino → preparar el recorrido → salir y navegar → registrar → volver a consultar lo vivido**. Los módulos son áreas funcionales de una misma aplicación Android, no aplicaciones independientes ni microservicios.

### Cómo se conectan

```mermaid
flowchart TB
    PERSONA["Persona que explora o realiza una salida"] --> HOME["Inicio RastroX"]
    HOME --> EXPLORE["Explorar lugares"]
    HOME --> PLAN["Planificar recorridos"]
    HOME --> GPS["Registrar y navegar"]
    HOME --> LIBRARY["Biblioteca personal"]

    EXPLORE --> CATALOG["Catálogo geográfico<br/>categorías y coordenadas"]
    EXPLORE --> DESTINATIONS["Mis lugares<br/>destinos, notas y favoritos"]
    CATALOG --> LOCAL["Almacenamiento local"]
    DESTINATIONS --> LOCAL

    PLAN --> ROUTE["Selección de perfil<br/>Auto · Trekking · Bicicleta · Kayak"]
    ROUTE --> BROUTER["BRouter local<br/>perfiles y segmentos regionales"]
    ROUTE -. "consulta online autorizada" .-> PROVIDERS["Proveedores de rutas<br/>ORS / OSRM"]
    CATALOG -. "geocodificación autorizada" .-> GEOCODE["Photon / datos geográficos"]

    GPS --> ANDROID["Servicio GPS Android"]
    GPS --> GUIDANCE["Guía sobre el track<br/>alertas e indicaciones"]
    GUIDANCE --> VOICE["Voz offline<br/>modelo instalado localmente"]
    ANDROID --> TRACK["Track de actividad"]
    TRACK --> LOCAL
    LIBRARY --> TRACK
    LIBRARY --> DESTINATIONS
    LIBRARY --> FORMATS["GPX · TCX · KML/KMZ<br/>FIT · GeoJSON"]

    OFFLINE["Preparación sin conexión"] --> TILES["Cartografía visual<br/>teselas XYZ/TMS importadas"]
    OFFLINE --> SEGMENTS["Datos de ruteo<br/>BRouter .rd5"]
    OFFLINE --> VOICES["Modelo de voz<br/>descarga previa opt-in"]
    TILES --> MAP["Vista de mapa"]
    SEGMENTS --> BROUTER
    VOICES --> VOICE
    TRACK --> MAP

    LOCAL --> DEVICE["Datos en el dispositivo"]
    BROUTER --> DEVICE
    VOICE --> DEVICE
    PROVIDERS -. "solo durante la consulta" .-> PLAN
    GEOCODE -. "resultado confirmado" .-> DESTINATIONS

    classDef local fill:#e8efe7,stroke:#52775a,color:#1c3c29
    classDef online fill:#f8eee5,stroke:#b9784e,color:#56341f
    class LOCAL,TRACK,BROUTER,VOICE,TILES,SEGMENTS,VOICES local
    class PROVIDERS,GEOCODE online
```

Las líneas continuas representan relaciones dentro del dispositivo. Las líneas punteadas representan consultas de red que requieren una acción iniciada y autorización visible; RastroX no mantiene una sincronización remota permanente.

### Responsabilidad de cada módulo

| Módulo | Qué resuelve | Se relaciona con |
|---|---|---|
| **Inicio y navegación** | Punto de entrada a las tareas principales y accesos a la biblioteca | Todos los módulos |
| **Explorar** | Catálogo geográfico, búsqueda, categorías, lugares cercanos y fichas | Mis lugares, mapa y geocodificación |
| **Mis lugares** | Destinos personales, coordenadas, notas, clasificación y valoración privada | Explorar, planificador y almacenamiento local |
| **Planificador** | Origen, destino, perfiles, alternativas y paradas | BRouter, proveedores online y lugares |
| **GPS y navegación** | Seguimiento, guía sobre un track, alertas, pausas y voz | Servicio Android, biblioteca y TTS |
| **Mis recorridos** | Tracks grabados o importados, colecciones, métricas y desnivel | GPS, importadores y almacenamiento local |
| **Mapas sin conexión** | Importación de cartografía visual y datos regionales de ruteo por separado | Renderizador de mapas y BRouter |
| **Voz offline** | Preparación y uso local de modelos de síntesis de voz | Navegación y almacenamiento privado |
| **Ajustes y privacidad** | Apariencia, unidades, proveedores opt-in y preferencias | Toda la aplicación |

### Dos recursos offline que no hay que confundir

- **Mapa visual:** teselas raster que permiten ver el terreno. Se importan desde un paquete XYZ/TMS autorizado.
- **Ruteo BRouter:** segmentos regionales y perfiles que permiten calcular recorridos outdoor. No contiene imágenes de mapa.

La voz offline es un tercer recurso: primero se descarga e instala un modelo compatible; después puede sintetizar indicaciones localmente. El GPS no necesita una conexión de datos para recibir posiciones, aunque depende del hardware y del entorno.

### Límites de las integraciones

La planificación y la geocodificación pueden consultar proveedores de red después de una confirmación. Esas consultas no convierten en online las funciones locales: tracks, biblioteca, GPS, recursos importados y ruteo BRouter preparado permanecen en el dispositivo. No existe sincronización automática de recorridos o destinos con una cuenta remota.

---

<a id="preparar-una-salida-sin-conexion"></a>
## 📴 Preparar una salida sin conexión

El modo offline de RastroX se prepara con recursos diferentes. **Tener datos de ruteo no significa tener un mapa visual**, y tener un mapa guardado no significa tener datos para calcular rutas.

| Recurso | Qué permite | Qué necesitás preparar |
|---|---|---|
| **GPS y tracks** | Grabar una actividad o seguir un recorrido ya cargado | Track disponible en el dispositivo y permisos de ubicación |
| **Voz de navegación** | Escuchar indicaciones sin Internet | Descargar previamente una voz compatible desde Ajustes → Voz de navegación y probarla |
| **Ruteo BRouter** | Calcular recorridos outdoor localmente | Importar los datos regionales .rd5 y elegir un perfil compatible |
| **Mapa visual** | Ver el fondo cartográfico sin conexión | Importar por separado un paquete raster XYZ/TMS legítimo en formato ZIP |

### 🧩 BRouter: datos de ruteo regional

RastroX integra el motor de rutas BRouter dentro del APK Android. Los segmentos regionales se instalan por separado para no aumentar el tamaño de la aplicación.

El repositorio incluye un primer paquete para Misiones y áreas limítrofes:

- [Paquete regional BRouter de Misiones](data/offline/brouter/rastrox-brouter-misiones.zip)
- [Manifiesto y cobertura](data/offline/brouter/rastrox-brouter-pack.json)
- [Checksum SHA-256](data/offline/brouter/rastrox-brouter-misiones.zip.sha256)

La cobertura es **parcial** y no representa toda la provincia ni Argentina. Sus límites geográficos son west **-57.5**, south **-28.5**, east **-53.5**, north **-25.5**. El inicio, el destino y el trayecto deben quedar dentro de los segmentos instalados. Los perfiles integrados son trekking, fastbike, gravel y MTB; no son perfiles de navegación automotriz.

Para instalarlo en la app, abrí un mapa → menú de herramientas → **Mapas sin conexión** → **Importar datos de ruteo outdoor**.

### 🗺️ Cartografía visual

El paquete BRouter **no contiene teselas ni imágenes de mapa**. Para ver cartografía sin conexión hay que importar otro ZIP, esta vez con teselas raster XYZ o TMS y su manifiesto RastroX.

Actualmente el repositorio no incluye un paquete raster regional de Misiones listo para instalar. Podés preparar uno desde datos obtenidos legítimamente y con permiso de uso, respetando la licencia y atribución del proveedor. El servidor público estándar de teselas de OpenStreetMap no habilita descargas masivas.

La guía de formato y el generador local están en [Paquetes de mapas offline](docs/PAQUETES_MAPAS_OFFLINE.md). Para importar el ZIP: mapa → menú de herramientas → **Mapas sin conexión** → **Importar cartografía base**.

### 🔊 Voz offline

Los modelos de voz no están incluidos en el APK. Requieren una descarga inicial iniciada por el usuario desde **Ajustes → Voz de navegación**. Después de instalar una voz compatible, la síntesis se ejecuta localmente y puede funcionar en modo avión.

Daniela (Argentina) es la opción recomendada para la primera prueba; Ald (México) es una alternativa. Seleccioná una voz instalada y usá **Probar voz** antes de salir. Una voz Android que requiera conexión no cuenta como voz offline.

**Antes de salir:** abrí la ruta, verificá que el área esté cubierta por los datos que importaste, probá el GPS y la voz, y comprobá el funcionamiento en modo avión. La prueba de campo detallada está en [Guía de prueba piloto Android](docs/PRUEBA_PILOTO_ANDROID.md).

---

<a id="primeros-pasos"></a>
## 🚀 Primeros pasos

### Para usar la aplicación

1. Instalá el APK de prueba correspondiente al commit que querés validar.
2. Abrí RastroX. El espacio de trabajo local no requiere registro ni una cuenta remota.
3. Entrá en **Explorar** para descubrir lugares, o en **Mis lugares** para guardar tus propios destinos.
4. Desde **Mis recorridos**, importá un track existente o consultá los que ya guardaste.
5. Para registrar una salida, iniciá una actividad GPS, concedé los permisos solicitados y comprobá que la ubicación sea estable.
6. Si vas a salir sin señal, prepará previamente cartografía, segmentos BRouter, track y voz offline según corresponda.

### Importar un recorrido

Desde el almacenamiento del teléfono podés seleccionar archivos GPX, TCX, KML, KMZ o FIT. También se admiten archivos FIT dentro de ZIP. La importación se procesa localmente; no se envía el track a un servidor.

### Guardar y transferir destinos

La biblioteca **Mis destinos** admite exportar e importar colecciones de puntos mediante GeoJSON estándar. Este archivo contiene destinos, no una copia completa de tracks, fotografías o cartografía.

---

<a id="recorridos-y-formatos-compatibles"></a>
## 📂 Recorridos y formatos compatibles

| Formato | Importación | Exportación |
|---|:---:|:---:|
| GPX | ✓ | ✓ |
| TCX | ✓ | — |
| KML / KMZ | ✓ | — |
| FIT | ✓ | — |
| ZIP con archivos FIT | ✓ | — |
| GeoJSON de destinos | ✓ | ✓ |

La importación FIT aprovecha el parser completo de FIT Parser y conserva, cuando están presentes y pueden asociarse, segmentos por vuelta, puntos de curso, métricas deportivas y campos de desarrollador. La exportación de recorridos se realiza en GPX; no equivale a una exportación FIT nativa.

Los formatos y metadatos disponibles dependen del archivo de origen. RastroX no inventa datos que no estén presentes en el track.

---

<a id="privacidad-y-conexiones"></a>
## 🔒 Privacidad y conexiones

RastroX está diseñada para trabajar con almacenamiento local:

- Inicia una sesión anónima local; no exige registrarse.
- Los recorridos, destinos, fotografías y colecciones se procesan y conservan en el dispositivo.
- No realiza sincronización periódica con un backend ni descarga teselas automáticamente.
- GPX, TCX, KML, KMZ, FIT y GeoJSON se procesan localmente.
- Las capas HTTP genéricas del WebView están bloqueadas para evitar tráfico externo no previsto.

Hay dos operaciones de red dedicadas, aisladas y opt-in:

1. **Planificación de viajes:** después de una confirmación visible, el plugin nativo puede consultar proveedores habilitados para rutas, geocodificación, datos OSM o funciones de IA.
2. **Descarga de voz:** el usuario elige un modelo del catálogo de Ajustes y solicita su descarga. La aplicación valida su integridad y lo guarda en el espacio privado local.

La conexión inicial para descargar una voz y las consultas online del planificador requieren Internet. Una vez instalados los modelos y preparados los datos locales, la grabación GPS, la biblioteca, la lectura de tracks y el seguimiento de una ruta cargada pueden seguir funcionando sin conexión.

**Importante:** exportá tus recorridos y destinos antes de desinstalar la app o cambiar de dispositivo. GeoJSON permite transferir destinos; GPX permite exportar recorridos. No representa una copia completa de todos los datos de la aplicación.

Más detalles: [Validación del modo local](docs/VALIDACION_MODO_LOCAL.md) e [Integraciones externas](docs/INTEGRACIONES_EXTERNAS.md).

---

<a id="ejecutar-desde-el-codigo-fuente"></a>
## 🛠️ Ejecutar desde el código fuente

### Requisitos

- Git con soporte para submódulos.
- Node.js **24**.
- JDK **21**.
- Android SDK **36** y Build Tools **36.0.0**.
- Python 3 para los scripts auxiliares.

### Clonar e inicializar

La aplicación base, el parser FIT y BRouter se mantienen como submódulos completos en commits fijados.

~~~bash
git clone --recurse-submodules https://github.com/JavierGrecco/RastroX.git
cd RastroX

# Inicializa/verifica los submódulos y aplica las personalizaciones RastroX.
./scripts/rastrox.sh bootstrap
~~~

Si clonaste sin --recurse-submodules, el comando bootstrap inicializa los submódulos recursivamente.

### Instalar, probar y compilar

~~~bash
# Instalar dependencias del proyecto Android integrado.
./scripts/rastrox.sh install

# Ejecutar las pruebas web del upstream.
./scripts/rastrox.sh test

# Construir el APK de depuración.
./scripts/rastrox.sh build-debug

# Consultar versiones y estado de los submódulos.
./scripts/rastrox.sh status
~~~

El APK se genera en:

~~~text
upstream/trailence-front/android/app/build/outputs/apk/debug/app-debug.apk
~~~

El script verifica los commits fijados, aplica los parches RastroX, prepara los módulos Java runtime de BRouter, integra el runtime sherpa-onnx y compila el APK Android. Las voces y los paquetes regionales de mapas/ruteo se instalan por separado; no se incrustan todos esos datos en el APK.

La CI ejecuta además validaciones Python, codegen/type-check/tests de FIT Parser, pruebas Gradle de BRouter, suite web y compilación Android. Consultá el [workflow RastroX Android](.github/workflows/android-ci.yml).

---

<a id="arquitectura-del-proyecto"></a>
## 🧱 Arquitectura del proyecto

RastroX reutiliza proyectos completos y versionados; las diferencias propias se mantienen en parches auditables.

### Cómo está construida la aplicación

```mermaid
flowchart TB
    USER["Persona usuaria"] --> UI["Interfaz RastroX<br/>Ionic / Angular"]
    UI --> APP["Servicios y módulos<br/>TypeScript"]
    APP --> STORE["Persistencia local<br/>Trailence"]
    APP --> BRIDGE["Puente Capacitor"]
    BRIDGE --> GPS["GPS y actividad<br/>servicio Android"]
    BRIDGE --> NAV["Navegación y voz<br/>plugin nativo"]
    BRIDGE --> ROUTING["BRouter Java<br/>motor offline"]
    APP --> FIT["FIT Parser<br/>importación FIT"]
    APP -. "consulta online autorizada" .-> NETWORK["Proveedores externos<br/>rutas / geocodificación"]
    MAPS["Teselas importadas"] --> UI
    DATA["Segmentos regionales .rd5"] --> ROUTING
    VOICE["Modelo de voz instalado"] --> NAV
    GPS --> STORE
    ROUTING --> APP
```

La interfaz, los servicios de producto y los adaptadores nativos conviven en el mismo producto. No hay un backend propio que sincronice la biblioteca en segundo plano. Los recursos externos se incorporan como componentes versionados o como datos locales importados, cada uno con su procedencia y licencia.


| Ruta | Contenido |
|---|---|
| **upstream/trailence-front/** | Aplicación base Ionic/Angular, Android/Capacitor, GPS, mapas, biblioteca, recursos y pruebas. Trailence v2.3.3 fijado por commit. |
| **upstream/fit-parser/** | Proyecto FIT Parser completo: perfil, decoder, encoder, tipos, ejemplos y pruebas. |
| **upstream/brouter/** | Motor BRouter completo, módulos Java runtime, perfiles, herramientas y pruebas. |
| **patches/trailence/** | Parches versionados para adaptar Trailence a RastroX. |
| **scripts/** | Bootstrap, personalizaciones, validaciones, empaquetado de mapas y compilación. |
| **data/offline/brouter/** | Paquete regional, manifiesto y checksum de BRouter para Misiones. |
| **docs/** | Arquitectura, guías de uso, privacidad, mapas, navegación y pruebas de campo. |
| **app/** | Prototipo nativo Kotlin anterior, conservado como referencia; no es el APK principal actual. |

### Componentes principales

- **Trailence v2.3.3** — base completa de la aplicación Ionic/Angular y Android, con licencia Apache-2.0.
- **FIT Parser** — parser y herramientas FIT de código abierto, fijado como submódulo MIT.
- **BRouter v1.7.10** — motor de ruteo offline, fijado como submódulo MIT. Su aplicación Android independiente no se incluye en RastroX.
- **Personalizaciones RastroX** — identidad visual outdoor, inicio, catálogo y destinos, planificación, GPX/GPS, importación FIT, navegación, preparación offline y puentes nativos opt-in.

El criterio de integración y actualización está explicado en [Estrategia de reutilización](docs/ESTRATEGIA_REUTILIZACION.md). La responsabilidad de los módulos de producto y sus relaciones se describe arriba; las reglas de integración de código se detallan en este apartado.

---

<a id="calidad-y-estado-del-piloto"></a>
## 🧪 Calidad y estado del piloto

**Última validación automatizada de `main`:** [RastroX Android #591](https://github.com/JavierGrecco/RastroX/actions/runs/47229046867), del 3 de diciembre de 2026, sobre el commit `47253f3ae0744ac0746bc037cfdc04930460e40b`. Terminó en **success** y publicó el APK debug enlazado arriba.

La ejecución verificó:

- Validación del tooling y del baseline de seguridad Android; la inspección del APK confirmó `targetSdk 36`, paquete RastroX y ausencia de permisos de ubicación permanente e instalación de paquetes.
- FIT Parser: codegen, chequeo de tipos y pruebas automatizadas correctas.
- BRouter: suite Gradle correcta.
- Trailence/RastroX: **119/119 pruebas web exitosas**.
- Compilación e instalación del APK Android debug correctas.
- Smoke en emulador Android 15 / API 35: inicio de la app, tres acciones principales del inicio y recuperación del WebView después de un crash controlado.
- Fallback de mapa: **4/4 teselas sintéticas cargadas** después de 8 fallos de `fetch()` inducidos por el test y 8 respuestas directas de imagen.

La evidencia del emulador está en el [artefacto de capturas, JSON y logs](https://github.com/JavierGrecco/RastroX/actions/runs/47229046867/artifacts/15784588367). El test del mapa usa PNG sintéticas: demuestra el fallback del WebView, **no** la descarga real de OpenStreetMap ni la disponibilidad de cartografía offline.

Una CI verde demuestra que el código pasó esas validaciones automáticas. **No demuestra por sí sola** que el GPS reciba señal correctamente en cada teléfono, que la voz se escuche con claridad, que el servicio continúe con la pantalla apagada o que la batería tenga autonomía suficiente.

Antes de considerar validada una experiencia de campo, hay que probar en un dispositivo físico:

- Permisos y precisión GPS al aire libre.
- Grabación, pausa, reanudación y guardado de una actividad real.
- Navegación de un track con giros y desvíos.
- Reproducción de voz en modo avión.
- Continuidad con pantalla bloqueada y recuperación tras interrupciones.
- Importación de los datos BRouter y cobertura real de la ruta.
- Cartografía raster offline, si se necesita visualizar el mapa sin conexión.
- Consumo de batería, accesibilidad y comportamiento del fabricante Android.

### Límites conocidos

- El catálogo de Misiones contiene **122 lugares**. Las fichas conservan procedencia; la revisión de las fuentes del catálogo indicada en el código es del 30 de noviembre de 2026.
- La cobertura BRouter disponible es regional y parcial; el paquete de Misiones y frontera Brasil no cubre toda Misiones ni todo el país.
- No se distribuye un paquete raster de mapa visual de Misiones listo para instalar. Los datos BRouter calculan rutas y no contienen imágenes de mapa.
- RastroX no descarga teselas ni segmentos automáticamente.
- La guía GPS depende de la geometría y de los metadatos del recorrido; no es un navegador vehicular completo. El recálculo online por calles es opcional, requiere configuración y todavía necesita validación física.
- La exportación FIT sin pérdida de todas las métricas y el backup/restauración portable de la biblioteca completa siguen pendientes.
- Una ruta o un camino importado no garantiza que el acceso siga abierto, sea transitable o seguro. Verificá las condiciones locales y respetá señalización, cierres y propiedades privadas.

La matriz de preparación y los pasos de aceptación están en [Prueba piloto Android](docs/PRUEBA_PILOTO_ANDROID.md) y [Industry launch readiness](docs/INDUSTRY_LAUNCH_READINESS.md).

---

<a id="documentacion"></a>
## 📚 Documentación

### Uso y funciones

- [Grabación GPS](docs/GRABACION_GPS.md)
- [GPS en vivo](docs/GPS_EN_VIVO.md)
- [Navegación GPS y voz](docs/NAVEGACION_GPS_VOZ.md)
- [Voces offline](docs/VOZ_TTS_OFFLINE.md)
- [Importación de recorridos GPX](docs/IMPORTACION_GPX.md)
- [Destinos guardados](docs/DESTINOS_GUARDADOS.md)
- [Biblioteca de destinos](docs/BIBLIOTECA_DESTINOS.md)
- [Catálogo geográfico y destinos](docs/CATALOGO_GEOGRAFICO_Y_DESTINOS.md)
- [Análisis de dificultad y actividades](docs/ANALISIS_DIFICULTAD_Y_ACTIVIDADES.md)
- [Planificación de viajes e IA](docs/PLANIFICACION_VIAJES_IA.md)

### Mapas, privacidad y desarrollo

- [Mapas offline](docs/MAPAS_OFFLINE.md)
- [Paquetes de mapas offline](docs/PAQUETES_MAPAS_OFFLINE.md)
- [Validación del modo local](docs/VALIDACION_MODO_LOCAL.md)
- [Integraciones externas](docs/INTEGRACIONES_EXTERNAS.md)
- [Copias de seguridad](docs/COPIAS_DE_SEGURIDAD.md)
- [Arquitectura y reutilización](docs/ESTRATEGIA_REUTILIZACION.md)
- [Auditoría de proyectos incorporados](docs/AUDITORIA_PROYECTOS_INCORPORADOS.md)
- [Revisión UX y visual](docs/REVISION_UX_VISUAL.md)
- [Flujo de ramas y pull requests](docs/FLUJO_DE_RAMAS.md)
- [Guía de prueba piloto Android](docs/PRUEBA_PILOTO_ANDROID.md)

---

<a id="licencias"></a>
## 📜 Licencias

El código propio de RastroX se publica bajo MIT (ver [LICENSE](LICENSE)). Los componentes integrados mantienen sus licencias y avisos originales: Trailence declara Apache-2.0, y FIT Parser y BRouter utilizan MIT. También deben respetarse las licencias, atribuciones y condiciones particulares de mapas, datos geográficos, proveedores y modelos de voz.

Los avisos de terceros se conservan en el repositorio y en los recursos legales de la aplicación. Consultá cada licencia antes de redistribuir código, datos cartográficos o modelos.

---

<div align="center">
  <p><strong>RastroX · Seguí tu camino, guardá tus descubrimientos.</strong></p>
  <p><sub>Exploración, rutas y recuerdos outdoor en un espacio local.</sub></p>
</div>
