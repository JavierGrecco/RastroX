# Mapas offline en RastroX

## Motor cartográfico

RastroX utiliza Mapsforge para renderizar mapas vectoriales offline.

Dependencia fijada:
- org.mapsforge:mapsforge-map-android:0.25.0

La documentación de Maven Central consultada lista 0.25.0, mientras el repositorio upstream Mapsforge muestra la release 0.31.0. Se fija 0.25.0 porque es la versión publicada en el repositorio Maven consultado y cuenta con Javadoc de su API. Revaluar cuando la versión upstream nueva esté publicada en un repositorio Maven accesible.

Mapsforge se distribuye bajo LGPL-3.0 con excepciones/waivers específicos documentados por su proyecto. Mantener los avisos de licencia. No copiar ni modificar su código fuente sin revisar la licencia aplicable.

## Formato importado

En esta fase se admite archivo Mapsforge .map:
1. Tocar "Agregar mapa offline (.map)".
2. Elegir el archivo descargado previamente.
3. RastroX lo copia al almacenamiento privado.
4. La cabecera se valida con MapFile antes de incorporarlo a la biblioteca.
5. Se puede abrir el mapa y, si se elige un recorrido, se superponen sus segmentos GPX.

La pantalla de mapa no requiere internet.

## Fuentes posibles de mapas

- Mapsforge Download Server: https://download.mapsforge.org/maps/v5/
- Mirror universitario: https://ftp-stud.hs-esslingen.de/Mirrors/download.mapsforge.org/maps/v5/
- Alternativas Libres: https://alternativaslibres.org/es/downloads-mf.php

Las fuentes ofrecen mapas globales, por país o por región. Consultar siempre el tamaño y fecha de actualización. El mapa de Argentina completo de Mapsforge es grande (más de 500 MB en el índice consultado); es mejor descargar solo las regiones necesarias cuando estén disponibles.

El servidor de descargas Mapsforge indica que sus mapas se basan en datos OpenStreetMap y que su servidor principal no está pensado para descargas masivas. Descargar únicamente las regiones que el usuario necesite.

## Atribución y ODbL

Los datos OpenStreetMap son © OpenStreetMap contributors y están licenciados bajo Open Data Commons Open Database License (ODbL). En la pantalla del mapa se muestra atribución visible y un enlace a https://www.openstreetmap.org/copyright.

Las condiciones de los archivos de mapas y estilos pueden incluir información adicional. Conservar también la atribución exigida por el proveedor del archivo descargado.

## Límites de esta fase

- El usuario importa mapas; todavía no hay gestor integrado de descargas regionales.
- No se ha implementado aún selección de estilo de mapa.
- Los waypoints GPX y el destino compartido/guardado se muestran como marcadores circulares en el mapa. Todavía no tienen etiquetas ni ficha emergente.
- No está conectada la posición GPS al mapa.
- No se han añadido capas DEM/curvas de nivel ni hillshading.
- No se ha probado aún en un teléfono real; la integración se considera experimental hasta completar CI e instalación en dispositivo.
