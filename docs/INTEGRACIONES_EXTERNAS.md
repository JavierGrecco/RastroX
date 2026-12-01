# Integraciones externas: Strava, Komoot y Google Maps

## Qué funciona hoy

RastroX mantiene las importaciones de recorridos y actividades en el dispositivo. Desde el menú de herramientas de cualquier mapa se puede iniciar **Importar recorridos y actividades** y seleccionar archivos compatibles:

- GPX: recorridos, tracks y waypoints que incluya el archivo.
- TCX: actividades/cursos y puntos GPS disponibles.
- FIT: actividades/cursos, métricas y vueltas admitidas por el parser integrado.
- KML/KMZ: líneas y puntos convertibles; no se preservan todos los estilos ni tipos de geometría KML.

La importación no requiere entregar contraseñas de otras plataformas y no envía los archivos a un servidor RastroX.

## Strava

**Disponible ahora: importación de archivos exportados por el usuario.** Exportá una actividad desde Strava en un formato admitido (GPX, TCX o FIT, según las opciones que ofrezca la actividad/cuenta) y elegí el archivo en RastroX.

**Pendiente: conexión de cuenta por OAuth.** No está implementada todavía. Una integración oficial requeriría registrar una aplicación, obtener el consentimiento del usuario mediante OAuth, solicitar solo los permisos estrictamente necesarios, proteger los tokens con Android Keystore y respetar límites y reglas de Strava. Para leer las actividades del propio usuario el permiso de lectura de actividades es distinto del permiso que permite acceder a actividades privadas; RastroX no debe pedir acceso amplio por defecto.

La capacidad de atletas conectados de las aplicaciones nuevas está limitada por Strava: el nivel inicial es de un atleta y la ampliación self-service permite llegar a diez; una integración de uso más amplio requiere revisión de Strava. La API también anunció el cambio de host de `www.strava.com/api/v3` a `api-v3.strava.com` a partir del 4 de enero de 2027. Antes de implementar OAuth hay que confirmar los límites y el endpoint vigentes en el panel de la aplicación.

Referencias oficiales:
- [Strava API v3](https://developers.strava.com/docs/reference/)
- [Autenticación y permisos OAuth](https://developers.strava.com/docs/authentication/)
- [Límites de uso de la API](https://developers.strava.com/docs/rate-limits/)
- [Cambios de API](https://developers.strava.com/docs/changelog/)

## Komoot

**Disponible ahora: importación GPX manual.** En Komoot, abrí Perfil, elegí una ruta guardada o una actividad completada y descargá el archivo GPX. Luego importalo desde RastroX.

El GPX de Komoot contiene la geometría del recorrido, pero no incluye los waypoints añadidos durante la planificación, los datos de navegación por voz ni los mapas de Komoot. Los puntos de interés que quieras conservar como lugares personales deben agregarse/importarse por separado. RastroX no automatiza el acceso a una sesión privada de Komoot ni utiliza endpoints no documentados.

Referencia oficial: [Exportar e importar rutas y actividades de Komoot](https://support.komoot.com/hc/en-us/articles/360023079531-Export-and-import-Routes-and-Activities).

## Google Maps

**Disponible ahora: consultar fuera de RastroX y guardar coordenadas aportadas por el usuario.** Desde una ficha se puede abrir Google Maps para consultar la información actual. También se pueden pegar enlaces que incluyan coordenadas o escribirlas manualmente; después el usuario asigna nombre, categoría y notas propias.

**No se copian automáticamente** nombres, direcciones, reseñas, puntuaciones, horarios, fotografías ni teselas de Google Maps a la biblioteca offline de RastroX. Tampoco se extraen resultados mediante scraping. Las condiciones de Google Maps Platform restringen el almacenamiento y la reutilización de contenido de Maps fuera de sus servicios. Los Place IDs tienen reglas específicas y podrían utilizarse en una futura integración oficial, pero no sustituyen la necesidad de respetar dichas condiciones.

Para incorporar marcadores propios de **Google My Maps**, abrí el mapa en la web y elegí Menú → Exportar a KML/KMZ; en RastroX seleccioná el KML desde Mis lugares. Actualmente se importan marcadores `Point`, no líneas/áreas ni archivos KMZ. Google Maps también ofrece exportar los datos **Saved** desde Takeout; un archivo GeoJSON con geometrías Point y coordenadas puede importarse, mientras que una lista CSV sin coordenadas no se puede posicionar automáticamente. Los nombres de columnas y el formato de Takeout pueden cambiar, por lo que hay que revisar el archivo antes de incorporarlo.

Los enlaces cortos que no incluyan coordenadas pueden necesitar abrirse primero en Google Maps y compartir/copiar la ubicación. RastroX todavía no resuelve todos los enlaces cortos automáticamente ni importa listas CSV sin coordenadas.

Referencias oficiales:
- [Google Maps Platform: términos de servicio](https://cloud.google.com/maps-platform/terms)
- [Políticas de Google Maps Platform](https://developers.google.com/maps/documentation/places/web-service/policies)
- [Google My Maps: exportar mapas a KML/KMZ](https://support.google.com/mymaps/answer/3109452?hl=es)
- [Google Maps: exportar listas guardadas mediante Takeout](https://support.google.com/maps/answer/7280933?hl=es)
- [Place IDs](https://developers.google.com/maps/documentation/places/web-service/place-id)

## Cómo sumar lugares de Misiones sin depender de una plataforma cerrada

Para el catálogo común y los mapas offline, RastroX prioriza datos abiertos (OpenStreetMap con atribución y licencia aplicables), fuentes oficiales de turismo/conservación y fichas que el usuario crea personalmente. Las fuentes y el nivel de verificación deben quedar visibles en cada ficha.

Un lugar procedente de un archivo personal o de datos abiertos se puede guardar como **Mis lugares**. Un nombre o una valoración que el usuario escriba por su cuenta es distinto de copiar la ficha o reseña protegida de un proveedor.

## Hoja de ruta de integración

1. Mantener la importación local multiarchivo y mostrar claramente la fuente detectada, el tipo de actividad y los metadatos realmente presentes.
2. Añadir pruebas con archivos de muestra reales y anonimizados de Strava, Komoot, Garmin y Wikiloc; verificar qué campos se conservan por formato.
3. Implementar Strava OAuth solo después de registrar la aplicación, revisar límites/capacidad, definir consentimiento y almacenamiento seguro de tokens, y diseñar la desconexión/eliminación de datos.
4. Mejorar la incorporación de lugares con importación de GeoJSON/KML/GPX y deduplicación por coordenadas/fuente; no construir conectores de scraping para plataformas cerradas.
5. Para Google Maps, mantener la consulta externa y la captura explícita del usuario o integrar únicamente APIs oficiales con sus restricciones.

