# Planificación de viajes, rutas, descubrimiento e IA en RastroX

## Módulo y navegación

La navegación visible se organiza por tareas de usuario, no por motores o formatos. La decisión y el detalle están en [UX_NAVEGACION_Y_ARQUITECTURA.md](UX_NAVEGACION_Y_ARQUITECTURA.md).

- **Actividad:** registrar y revisar actividades outdoor/deportivas; crear, editar, importar y seguir recorridos.
- **Explorar:** descubrir recorridos compatibles y lugares de interés; el catálogo offline inicial corresponde a Misiones.
- **Viajes:** planificar un trayecto de carretera, comparar alternativas, descubrir paradas y calcular desvíos.
- **Mi biblioteca:** recorridos, actividades, destinos y regiones/mapas guardados.
- **Configuración y privacidad:** menú de cuenta/perfil; proveedores IA, claves cifradas, cuotas y autorizaciones.

BRouter y las herramientas de mapas offline se ofrecen dentro del mapa, cuando el usuario está trabajando con un recorrido o preparando una región. No son secciones principales independientes. La barra de navegación inferior persistente es una evolución futura y requiere adaptar la navegación nativa de Trailence y probarla en Android y web.

## Arquitectura del viaje

El flujo separa tareas que no deben confundirse:

1. Geocodificación de origen y destino mediante Photon.
2. Cálculo de rutas de carretera: HeiGIT/openrouteservice cuando está configurado, con OSRM público como respaldo de bajo volumen.
3. Descubrimiento de lugares: OpenStreetMap/Overpass a lo largo de las rutas alternativas y alrededor del destino.
4. Investigación web: Tavily Search cuando hay clave y cuota.
5. Priorización: el proveedor IA disponible analiza rutas y POI; no inventa geometrías, accesos, horarios ni puntuaciones.
6. Decisión del usuario: elegir ruta, guardar destinos o calcular un desvío por carretera pasando por un atractivo concreto.

El mapa dibuja las alternativas y los candidatos. La distancia de un POI al corredor es una aproximación en línea recta. El desvío real se consulta bajo demanda para evitar cientos de llamadas, gasto y carga de servidores.

## Proveedores IA y orden free-first

El orden predeterminado es OpenRouter, Gemini, Groq, Cerebras, DeepSeek y OpenAI. Cada proveedor puede reordenarse desde Servicios e IA. RastroX continúa con el siguiente cuando hay error de autenticación, cuota, saldo, rate limit, timeout o error temporal. Cerebras (crédito promocional), DeepSeek y OpenAI se omiten por defecto: hay que activar explícitamente “Permitir proveedores con crédito o de pago” para que puedan generar consumo después de las opciones gratuitas.

- OpenRouter: modelo openrouter/free para elegir un modelo gratuito disponible. Las variantes gratuitas publican límites por minuto y día.
- Gemini: cuota gratuita en modelos seleccionados; revisar política de datos del nivel gratuito.
- Groq: nivel gratuito con cuotas por modelo y cuenta.
- Cerebras: crédito promocional inicial; no se considera gratuito permanente.
- DeepSeek: incluido como alternativa económica; el modelo inicial deepseek-flash está en la documentación actual. La API requiere saldo o promoción vigente.
- OpenAI: respaldo opcional de pago por uso.

Tavily Search es un proveedor separado. Su plan gratuito publica créditos mensuales; cuando no responde o se agotan, RastroX omite esa capa y sigue con la información OSM y los proveedores IA restantes.

## Rutas y servicios de mapas

HeiGIT/openrouteservice usa el endpoint actual en api.heigit.org. El host api.openrouteservice.org fue retirado en noviembre de 2026. Se necesita crear una clave en HeiGIT; la cuota depende del plan vigente.

OSRM público se utiliza solo como respaldo de planificación personal de bajo volumen. Es una instancia de demostración, no un SLA ni un servicio garantizado.

Photon geocodifica nombres de localidades. Overpass se consulta en muestras limitadas de las rutas y se reintenta con una instancia alternativa si la primera está saturada. No se descarga un país completo y se limita el número de POI que se procesan.

El routing online actual de esta primera versión es de conducción. BRouter sigue como motor offline de actividades outdoor en las regiones cuyos segmentos .rd5 estén instalados.

## Privacidad y manejo de claves

Las credenciales de proveedores se cifran con Android Keystore y no se guardan en Git ni en localStorage. El permiso INTERNET se utiliza exclusivamente mediante dos puentes nativos opt-in: `RastroxTrip` para el planificador online (con hosts/rutas permitidos en código) y `RastroXTtsPlugin` para descargar, a pedido del usuario, modelos del catálogo de voces offline (URLs fijadas en código y hashes verificados). Las peticiones genéricas del WebView, la sincronización y las descargas automáticas siguen bloqueadas.

Antes de cada planificación, el usuario confirma que acepta enviar el origen/destino a geocodificación y routing, y las consultas necesarias a OSM/Tavily/IA según los proveedores activados. La IA recibe la ruta resumida y los candidatos de lugares, no la biblioteca completa, tracks privados, reseñas personales ni claves. El usuario puede borrar las credenciales guardadas en el dispositivo.

## Google Maps y rankings

Google Maps se abre externamente a pedido del usuario para consultar la ficha, estrellas y reseñas vigentes. Sus puntuaciones y reseñas no se copian al catálogo offline. RastroX conserva una valoración personal privada e independiente para ordenar los destinos guardados.

Para el trabajo sin conexión se priorizan fuentes oficiales, OpenStreetMap con su atribución/licencia, datos cuya licencia permita el uso y aportes propios del usuario.

## Proyectos abiertos que vale la pena evaluar

Ya incorporados o utilizados:
- BRouter para routing offline regional.
- OpenStreetMap y Overpass para POI.
- Photon para geocodificación.
- HeiGIT/openrouteservice y OSRM para ruteo online.
- Tavily para búsqueda web.

Próximo candidato: Valhalla. Es un motor open source basado en OpenStreetMap que admite auto, bicicleta, caminata y opciones multimodales, además de isócronas. Recomiendo evaluarlo primero autoalojado en Docker con extracts regionales y medir memoria, tamaño y actualización de tiles antes de empaquetarlo en Android.

Documentación oficial Valhalla:
https://valhalla.github.io/valhalla/api/
https://valhalla.github.io/valhalla/api/route/overview/
https://github.com/valhalla/valhalla

Alternativa: alojar nuestro propio openrouteservice sobre extracts OSM. Tiene routing, isócronas y matrices, pero requiere más infraestructura y memoria que una API móvil.
https://giscience.github.io/openrouteservice/getting-started/
https://github.com/GIScience/openrouteservice

## Fuentes y documentación de proveedores

- OpenRouter modelos gratuitos y límites: https://openrouter.ai/collections/free-models/ y https://openrouter.ai/pricing
- Gemini: https://ai.google.dev/gemini-api/docs/pricing
- Groq: https://console.groq.com/
- Cerebras: https://www.cerebras.ai/pricing
- DeepSeek modelos/API: https://api-docs.deepseek.com/api/create-chat-completion/ y https://api-docs.deepseek.com/quick_start/error_codes/
- OpenAI: https://openai.com/api/pricing/
- Tavily: https://www.tavily.com/pricing
- HeiGIT: https://api.heigit.org/
- Photon: https://photon.komoot.io/
- Overpass: https://wiki.openstreetmap.org/wiki/Overpass_API
- OpenStreetMap derechos y atribución: https://www.openstreetmap.org/copyright

## Límites conocidos

- POI, horarios, webs y nombres dependen de la cobertura OSM. Una ausencia no significa que el lugar no exista.
- Una ficha OSM no garantiza acceso público, senderos abiertos ni servicios vigentes.
- El desvío se calcula solo cuando el usuario selecciona el lugar.
- La navegación totalmente offline necesita descargar los mapas de fondo y los datos BRouter para esa región.
- Los viajes internacionales online no crean automáticamente paquetes offline completos para Brasil u otros países.
- La siguiente evolución debe añadir límites administrativos offline para clasificar cada tramo por países, provincias y localidades atravesadas; hasta entonces la ubicación de una ruta se corrige manualmente.

## Decisión

Mantener el planificador como módulo independiente; conservar BRouter para rutas offline regionales; usar HeiGIT/OSRM para comparar caminos internacionales online; consultar OSM para POI; Tavily para investigación verificable; y varios proveedores IA configurables para priorizar opciones. Evaluar Valhalla autoalojado antes de sumar un segundo motor nativo pesado al APK.