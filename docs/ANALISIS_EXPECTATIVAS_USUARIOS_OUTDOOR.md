# Qué esperan los usuarios de una app outdoor y brechas de RastroX

**Fecha del análisis:** 1 de diciembre de 2026  
**Alcance:** Android para senderismo, trekking, trail running, ciclismo, navegación GPS, mapas offline y biblioteca personal de lugares/recorridos.

## Resumen ejecutivo

RastroX ya cubre una parte amplia de las funciones que esperan los usuarios: funciona sin cuenta, guarda datos en el dispositivo, importa formatos GPS habituales, mantiene una biblioteca de lugares, ofrece cálculo BRouter local y navegación GPS con voz descargable. La propuesta local-first es una diferencia valiosa para actividades en zonas con señal débil.

Pero hay una diferencia entre **tener una función** y **poder confiar en ella en una salida real**. La mayor brecha no es agregar más pantallas: es hacer que la preparación offline sea simple y verificable. En el estado actual, cartografía visual, datos de ruteo, recorrido y voz se preparan por separado. Además, el paquete BRouter regional de Misiones tiene cobertura parcial y no incluye las teselas que dibujan el mapa. Un usuario puede tener un recorrido y ruteo disponibles, pero no tener el fondo cartográfico que espera ver.

También faltan evidencia de campo sobre estabilidad GPS/batería y una copia de seguridad completa de la biblioteca. La exportación FIT sigue siendo una brecha concreta; el recálculo online opcional por calles ya está implementado, pero falta validarlo físicamente con GPS real.

**Diagnóstico:** RastroX está bien encaminada en amplitud funcional y privacidad; todavía no satisface completamente la expectativa central de una app outdoor: salir de cobertura sabiendo que el mapa, el track y la navegación van a funcionar.

## Cómo se hizo este análisis

Se realizó una revisión cualitativa de conversaciones públicas en Reddit y reseñas de aplicaciones outdoor, buscando problemas repetidos de uso real: mapas offline, navegación, grabación GPS, batería, importación/exportación y organización de lugares. Se priorizaron discusiones publicadas durante 2026 y se contrastaron con ejemplos anteriores cuando describían necesidades funcionales claras.

Esto **no es una encuesta representativa** ni permite estimar porcentajes de usuarios. Los foros tienden a sobrerrepresentar errores y usuarios con problemas. Son señales de fricción y expectativas, no una medición estadística de todo el mercado.

## Qué dicen los usuarios

### 1. Offline: no alcanza con que la app diga que algo está descargado

En una conversación del 30 de noviembre de 2026, un usuario de Komoot explicó que había descargado tanto la ruta como la zona, pero el mapa seguía en blanco en una salida de senderismo. Otros participantes describieron rutas que tardaban varios minutos en aparecer o no estaban disponibles al abrir el modo offline. En noviembre y junio de 2026 aparecen quejas similares sobre rutas guardadas que no cargan, mapas incompletos y estados de descarga confusos.

La expectativa detrás de esas quejas es muy concreta:

- Ver con claridad qué zona y qué niveles de detalle están guardados.
- Saber si el recorrido completo está cubierto, no solo el punto de inicio.
- Abrir mapa y track sin Internet, sin pantallas de espera indefinidas.
- No confundir “ruta guardada” con “mapa disponible offline”.
- Poder comprobarlo antes de salir, con un modo de prueba sin conexión.

**Implicación para RastroX:** esta es la brecha número uno. RastroX ya separa la cartografía raster/vectorial de los datos BRouter, y admite paquetes XYZ/TMS. Es correcto técnicamente, pero no es una experiencia sencilla para el usuario común. Además, no descarga automáticamente teselas; hay que importar un paquete preparado externamente. El ZIP BRouter de Misiones es parcial y no reemplaza la cartografía visual.

### 2. Planificar y cambiar rutas sin quedar atrapado en una línea

En comunidades de trail running, usuarios valoran especialmente crear rutas offline, consultar el perfil de elevación y cambiar el recorrido sobre la marcha. También hay usuarios que encuentran los planificadores difíciles: faltan referencias de distancia, waypoints significativos o trazados simples de editar.

**Implicación para RastroX:** además de la detección de desvío y el aviso de regreso, ya existe un recálculo online opcional y separado por calles. Requiere consentimiento explícito, una clave ORS y conectividad; la posición y el destino se consultan contra Overpass y ORS. Solo acepta una vía pública compatible como origen y filtra todos los waytypes de la alternativa. Si la ubicación, la vía o la ruta no superan los filtros, conserva el recorrido original. No es el recálculo offline de BRouter ni se activa por defecto. La brecha actual es la validación física con GPS real en calles, ciclovías y trazas cercanas a senderos, además de comprobar que nunca proponga una ruta vial cuando el usuario sigue una huella o camino no compatible.

### 3. GPS en segundo plano y batería: la confianza se gana en el teléfono real

En septiembre de 2026 un usuario de OsmAnd relató que la navegación terminaba al apagar la pantalla. En otras discusiones de 2026 aparecen grabaciones largas que se interrumpen y consumos de batería difíciles de tolerar durante caminatas o recorridos de varias horas.

La expectativa es que la grabación no se detenga al bloquear el móvil, que la app informe cuándo perdió GPS o quedó pausada y que el consumo sea razonable. También se espera que la sesión sobreviva a interrupciones normales del teléfono.

**Implicación para RastroX:** hay implementación de servicio Android en primer plano y la guía piloto ya propone bloquear la pantalla durante una prueba. Pero la CI no demuestra que un Samsung, Motorola, Xiaomi u otro fabricante mantenga el servicio activo en campo. Todavía no hay evidencia de autonomía/consumo medido ni de continuidad GPS en dispositivos físicos. No debemos dar por resuelta esta necesidad hasta terminar la prueba de campo y repetirla en más de un fabricante.

### 4. Importar no es suficiente: los usuarios quieren conservar sus métricas

En octubre de 2026, una persona que probó Komoot se quejó de que la cadencia y el pulso estaban visibles mientras corría, pero desaparecieron después de guardar la actividad; también indicó que la exportación GPX no conservó la telemetría.

**Implicación para RastroX:** la importación FIT está mejor resuelta que en muchas apps: el proyecto preserva métricas de sesión, vueltas y campos de desarrollador. La salida actual documentada es GPX, que no representa todos los datos FIT. La brecha no es volver a implementar el importador: es ofrecer una salida que no destruya información (exportación FIT cuando sea válida y/o conservación del archivo original), y comprobar el ida y vuelta con archivos reales de Garmin, Strava, Komoot y otros dispositivos.

### 5. Los lugares guardados deben poder recuperarse, buscarse y entenderse

En marzo de 2026, usuarios de Google Maps se quejaron de no poder buscar bien dentro de sus propias listas, agrupar listas en carpetas y reutilizar etiquetas. En agosto y noviembre de 2026 otros pidieron poder buscar también en las notas, no solo visualizar los marcadores.

**Implicación para RastroX:** la biblioteca personal ya es una fortaleza: distingue recorridos y destinos, tiene búsqueda y filtros por país, provincia, localidad, actividad, categoría y valoración, además de notas y exportación GeoJSON. La revisión funcional debe confirmar si el texto libre busca también descripción/notas y procedencia. Como siguiente mejora, conviene permitir que el usuario encuentre un lugar por lo que escribió sobre él y que pueda ordenar/filtrar colecciones por viaje, zona y actividad. No hace falta priorizar una red social ni un feed público para resolver estos problemas.

### 6. Privacidad y transferencia entre dispositivos

El modo sin cuenta y el almacenamiento local de RastroX responden a un deseo real de no depender de un inicio de sesión o de una conexión para abrir los datos. A la vez, muchos usuarios esperan consultar su biblioteca desde más de un dispositivo y temen perderla al cambiar de teléfono, reinstalar o cerrar sesión en una app conectada.

**Implicación para RastroX:** no tener sincronización automática puede ser una decisión de privacidad legítima. Pero hay que compensarla con una copia portable completa, fácil de encontrar, con restauración comprobada y una advertencia visible antes de borrar o reinstalar. La copia actual documentada contiene recorridos GPX y destinos, pero no mapas grandes, fotos georreferenciadas ni todos los ajustes/datos. El backup automático de Android está deshabilitado, por lo que la copia manual no es un detalle opcional.

## Auditoría de RastroX frente a estas expectativas

| Necesidad | Estado comprobado en el repositorio | Evaluación |
|---|---|---|
| Usar la app sin cuenta y conservar datos localmente | Sesión anónima local; recorridos y lugares sin sincronización automática | **Fortaleza** |
| Importar recorridos de otras plataformas | GPX, TCX, KML, KMZ y FIT; conversión y validaciones | **Cubierto** |
| Preservar métricas FIT | Se conservan métricas y campos FIT en el modelo/importación; exportación final documentada como GPX | **Parcial: salida con posible pérdida** |
| Guardar y encontrar lugares | Biblioteca, notas, categorías, geografía, valoración privada y filtros | **Buena base; auditar búsqueda de notas** |
| Crear una ruta sin Internet | BRouter integrado y paquete regional importable | **Parcial: depende de cobertura instalada** |
| Ver mapas sin Internet | Caché e importación de teselas XYZ/TMS; no hay descarga automática ni paquete raster de Misiones incorporado | **Brecha crítica de preparación** |
| Seguir un track sin Internet | Navegación GPS y voz offline una vez instalada; ruta y datos requeridos deben estar preparados | **Implementado; falta validación física** |
| Recalcular tras un desvío | Recálculo online opt-in por calles, con clave ORS, consentimiento, verificación de vía pública OSM y filtro fail-closed de waytypes ORS; conserva la ruta original si falla | **Implementado; validación física pendiente** |
| Grabar con pantalla apagada | Servicio de ubicación en primer plano y prueba piloto definida | **Pendiente de campo** |
| Autonomía razonable | No hay mediciones comparables en dispositivos físicos | **No demostrado** |
| Recuperar biblioteca tras cambio de teléfono | Backup ZIP manual parcial; sin sync; mapas/fotos no incluidos | **Brecha alta** |
| Intercambiar planes con otras personas | Archivos estándar y compartir puntos; colaboración/sync entre cuentas no es el foco | **Parcial / decisión de producto** |

## Qué conviene hacer para cerrar la brecha

### Prioridad 0 — Preparación offline que inspire confianza

**Objetivo:** que antes de salir el usuario pueda responder “sí, tengo todo lo necesario” sin conocer términos como XYZ, TMS o BRouter.

1. Crear un flujo único **Preparar salida** que revise cuatro cosas por separado: mapa visual, datos de ruteo de la región, recorrido y voz offline.
2. Mostrar estados claros: listo, falta descargar/importar, cobertura parcial o no disponible. Nunca marcar “offline listo” solo porque exista un GPX.
3. Mostrar la cobertura real del paquete de ruteo y del mapa en el área de la ruta; alertar si hay tramos fuera de zona o niveles de zoom sin teselas.
4. Añadir una prueba de modo avión desde la propia app: comprobar que el mapa, el track, el GPS y la voz siguen funcionando, manteniendo Ubicación activada.
5. A futuro, facilitar descarga por área/ruta desde fuentes cartográficas con licencia y atribución adecuadas, con consentimiento explícito, control de tamaño, espacio libre, progreso, reintentos y verificación de integridad. No habilitar descargas genéricas sin definir antes proveedores, licencias y límites.

**Criterio de aceptación:** una ruta piloto se abre completa, con mapa de fondo y posición GPS, y se puede seguir con voz en modo avión. La app informa claramente qué componente falta cuando no se cumple.

### Prioridad 1 — Copia de seguridad realmente útil

1. Extender el respaldo a la biblioteca completa: tracks originales, metadatos, destinos, colecciones, fotos y registros personales aplicables.
2. Separar mapas/teselas pesadas como un paquete opcional, para no obligar a respaldar cientos de MB.
3. Incluir manifiesto versionado, integridad, verificación previa y resumen de qué se restaurará; evitar duplicados y permitir resolver conflictos.
4. Mostrar cuándo fue la última copia y advertir que los datos son locales antes de desinstalar o cambiar de móvil.

**Criterio de aceptación:** exportar en un teléfono, borrar datos de prueba, restaurar en otro perfil/dispositivo y comprobar rutas, lugares, notas, metadatos y archivos. No declarar “backup completo” si excluye datos; indicar exactamente qué quedó afuera.

### Prioridad 1 — GPS y consumo medidos en campo

1. Completar la prueba con pantalla apagada, llamadas/notificaciones, pausa y reanudación, modo avión y señal GPS variable.
2. Repetir en al menos dos fabricantes Android y un dispositivo compacto.
3. Registrar porcentaje de batería por hora, precisión GPS, intervalos entre puntos, cortes, reinicios y continuidad de voz.
4. Incorporar un estado visible de grabación/GPS/voz y mensajes de recuperación comprensibles, en lugar de que el usuario descubra al final que dejó de grabar.

**Criterio de aceptación:** sesiones largas finalizan correctamente sin cortes inesperados y el reporte permite comparar consumo por dispositivo. Definir umbrales de batería después de obtener un baseline real, no inventar uno.

### Prioridad 2 — Validar el recálculo online por calles en campo

La función ya está implementada como opción separada de la navegación base. Antes de darla por validada, probarla en un teléfono físico con GPS real: a pie por calles urbanas, en bicicleta por calles y ciclovías, y con una huella o sendero paralelo a una calle. Confirmar el consentimiento antes de enviar posición y destino a Overpass/ORS, la exigencia de precisión GPS de hasta 15 m y antigüedad menor de 45 s, el rechazo de vías privadas/no compatibles y el mantenimiento de la ruta original cuando una consulta o clasificación falla. Repetir la acción manual **Recalcular ahora por calles**. La función requiere Internet y clave ORS; no sustituye BRouter offline ni sirve para una actividad GPS libre sin destino.

### Prioridad 2 — Exportación deportiva sin pérdida

Ofrecer exportación FIT cuando la estructura y el origen lo permitan, y conservar/compartir el FIT original como alternativa. Añadir pruebas de importación-exportación con frecuencia cardíaca, cadencia, potencia, vueltas, timestamps y campos de desarrollador. En los formatos que no admitan un dato, indicar qué se perderá antes de exportar.

### Prioridad 3 — Organización y comodidad sin convertir RastroX en una red social

Auditar búsqueda por notas y descripciones; mejorar agrupación por viaje/zona/actividad y deduplicación de importaciones. Mantener valoración y reseña privadas por defecto. La sincronización y colaboración pueden evaluarse como opción futura, nunca asumirlas como requisito ni activarlas sin consentimiento.

## Cambios de producto recomendados

- Mantener el inicio por tareas —Actividad, Explorar, Viajes y Biblioteca— y no convertir las herramientas técnicas en secciones principales.
- Crear un camino básico guiado para el usuario casual y dejar parámetros, perfiles de ruteo, proveedores IA y formatos avanzados en opciones avanzadas.
- No pedir claves API ni explicar motores de IA a quien solo quiere guardar un lugar o seguir un GPX.
- Explicar antes de iniciar qué depende de Internet y qué ya está guardado localmente.
- No copiar reseñas ni puntuaciones protegidas de Google Maps; mantener fuentes de datos y niveles de verificación visibles.
- No presentar el catálogo de Misiones como garantía de acceso: horarios, permisos, estado de caminos, crecidas y restricciones deben confirmarse en fuentes actuales.

## Qué se propone cambiar ahora

Esta iteración incorpora un bloque informativo en el inicio **“Preparar una salida sin conexión”** que explica las cuatro piezas y la diferencia entre cartografía visual y datos BRouter. También hace más visible el carácter local de la biblioteca y la necesidad de exportar una copia antes de reinstalar o cambiar de dispositivo.

Es un primer cierre de brecha de comunicación, no la implementación del verificador offline. La próxima iteración técnica prioritaria es que la aplicación compruebe automáticamente cobertura, teselas y voz, en lugar de depender de una lista manual.

## Referencias de foros y reseñas

- [Komoot — offline no realmente offline: mapa descargado que queda en blanco (30 nov 2026)](https://www.reddit.com/r/komoot/comments/1y9hmsv/offline_mode_isnt_so_offline/)
- [Komoot — rutas guardadas que tardan o no cargan sin Internet (12 nov 2026)](https://www.reddit.com/r/komoot/comments/1xuro07/i_dont_understand_the_point_of_offline_mode_when/)
- [Komoot — flujo confuso al guardar rutas offline en Android (17 nov 2026)](https://www.reddit.com/r/komoot/comments/1xyfkok/save_routes_offline_or_online_only_workflow_still/)
- [Komoot — problemas de mapas offline en Android (13 sep 2026)](https://www.reddit.com/r/komoot/comments/1wf2ie1/map_loading_broken/)
- [OsmAnd — navegación que se detiene al apagar la pantalla (13 sep 2026)](https://www.reddit.com/r/OsmAnd/comments/1wfamdx/navigation_finishes_immediately_when_screen/)
- [OsmAnd — consumo de batería en caminatas largas (15 jun 2026)](https://www.reddit.com/r/OsmAnd/comments/1u69x8e/osmand_power_consumption/)
- [Komoot — pérdida de cadencia/pulso y exportación GPX incompleta (21 oct 2026)](https://www.reddit.com/r/komoot/comments/1xbxghi/canceling_my_trial_after_1_run_missing_sensor/)
- [Google Maps — búsqueda y carpetas para listas guardadas (2 mar 2026)](https://www.reddit.com/r/GoogleMaps/comments/1riqqff/anyone_else_frustrated_with_saved_lists/)
- [Google Maps — notas de lugares difíciles de encontrar (ago–nov 2026)](https://www.reddit.com/r/GoogleMaps/comments/1vlfiwy/organizing_saved_lists_with_notes/)
- [Trail running — demanda de planificación offline, perfiles y cambios de ruta (20 ago 2024)](https://www.reddit.com/r/trailrunning/comments/1ewjdj3/update_what_mapping_app_are_you_all_using_ive/)
- [Senderismo — dificultad para hallar un planificador sencillo (10 nov 2026)](https://www.reddit.com/r/hikingwithdogs/comments/1xsups7/looking_for_gps_app_recommendations/)

## Referencias internas de RastroX revisadas

- `README.md`
- `docs/PRUEBA_PILOTO_ANDROID.md`
- `docs/INDUSTRY_LAUNCH_READINESS.md`
- `docs/REVISION_UX_VISUAL.md`
- `docs/COPIAS_DE_SEGURIDAD.md`
- `docs/DESTINOS_GUARDADOS.md`
- `docs/ANALISIS_DIFICULTAD_Y_ACTIVIDADES.md`
- `upstream-customizations/trailence/src/app/pages/rastrox/rastrox.page.html`
- `upstream-customizations/trailence/src/app/pages/rastrox-trips/rastrox-trips.page.html`

**Conclusión:** no conviene sumar funciones de marketing ni una capa social antes de resolver la promesa esencial. RastroX debe ser la app que ayuda a preparar una salida y después funciona de forma predecible cuando no hay señal. La prioridad es demostrarlo, hacerlo fácil y proteger los datos del usuario.


## Avance posterior: primer preflight offline integrado

Se incorporó una primera comprobación local al Planificador de viajes. Lee la capa cartográfica activa, comprueba la caché de teselas en tres niveles de zoom a lo largo del recorrido, valida el track guardado y la voz seleccionada, e informa si una región BRouter cubre el trazado. El chequeo no descarga ni transmite datos.

Esto cierra la primera parte de la brecha de preparación, pero no equivale a un gestor regional de paquetes: no inventaría todos los mapas instalados ni certifica cada zoom o la franja alrededor del trayecto. La recepción GPS, el audio, el comportamiento con pantalla apagada y la batería siguen requiriendo pruebas físicas. El protocolo está en `docs/PLAN_VALIDACION_APK_PILOTO.md`.
