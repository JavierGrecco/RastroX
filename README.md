# RastroX

Aplicación Android personal para actividades outdoor, trekking, trail running, bicicleta y navegación GPS.

## Base de código

RastroX reutiliza como base funcional el proyecto completo [Trailence](https://github.com/trailence/trailence-front), fijado como submódulo en `upstream/trailence-front` al commit `ca67c521de2914621f392951598c6a471ecf99e3` (upstream v2.3.3).

Trailence ya contiene Android/Ionic/Angular/Capacitor, mapas offline, grabación y seguimiento de rutas, GPX, waypoints, perfiles de elevación, fotos georreferenciadas, colecciones y editor de tracks. Por ello, evitamos duplicar esas funcionalidades en código propio.

## Principios

- Offline-first: las funciones esenciales tienen que funcionar sin conexión.
- Local-first: la biblioteca personal permanece en el dispositivo.
- Sin servidor propio obligatorio ni cuenta RastroX.
- Reutilizar proyectos completos y maduros antes de desarrollar equivalentes.
- Mantener formatos abiertos e interoperabilidad.
- Preservar licencias, avisos y atribuciones de todos los upstreams.

## Submódulos

Clonar el repositorio con:

```bash
git clone --recurse-submodules https://github.com/JavierGrecco/RastroX.git
```

O, si ya está clonado:

```bash
git submodule update --init --recursive
```

- `upstream/trailence-front`: aplicación outdoor completa Trailence, Apache-2.0.

No se incorpora `trailence-back`: la primera versión de RastroX no debe necesitar backend propio.

## Personalizaciones previstas

- Identidad RastroX y configuración personal.
- Biblioteca unificada de recorridos importados desde Wikiloc y plataformas compatibles mediante archivos estándar.
- Destinos guardados desde Google Maps, geo: y coordenadas.
- Respaldo/recuperación portable de la biblioteca.
- Pruebas rigurosas del funcionamiento offline sin registro.
- Integración con Wear OS y Android Auto cuando no exista ya en el upstream.

## Prototipo nativo

El módulo `app/` en la raíz contiene experimentos Kotlin de importación GPX, mapa Mapsforge, GPS y respaldo. Se conserva como prototipo; Trailence será la base del producto para evitar dos aplicaciones paralelas y duplicación de código.

## Licencias

Ver `docs/ESTRATEGIA_REUTILIZACION.md` y conservar el archivo `LICENSE` del submódulo. Trailence usa Apache-2.0; cada dependencia y los datos cartográficos mantienen sus propias condiciones.
