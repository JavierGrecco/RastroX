# Voces offline y síntesis de voz en RastroX

**Estado:** motor, catálogo y conexión con la navegación integrados en `main`. La compilación Android incluye el runtime nativo; los modelos de voz se instalan bajo demanda en cada dispositivo.

## Cómo funciona

RastroX integra sherpa-onnx v1.13.8 para sintetizar voces Piper/VITS directamente en Android, sin servicio remoto. Las bibliotecas JNI y ONNX Runtime se descargan durante el build desde el release oficial, se verifican por SHA-256 y se incluyen en el APK para las ABI Android `arm64-v8a`, `armeabi-v7a`, `x86` y `x86_64`.

Los modelos neuronales no se incrustan en el APK. Se descargan una sola vez desde **Ajustes → Voz de navegación**, se verifican y se instalan en el almacenamiento privado de la aplicación. Después de instalados, el audio de prueba y las instrucciones de navegación se generan localmente y funcionan sin conexión. El APK, por sí solo, no garantiza que haya una voz instalada.

El plugin nativo `RastroXTts` ofrece catálogo, descarga, verificación, selección persistente, muestra de voz, velocidad y detención. El servicio Android de navegación consume esa misma selección: las indicaciones de inicio, giros, desvío, reingreso, llegada y distancia de actividad se sintetizan usando la voz elegida.

## Catálogo disponible

| Voz | Región | Perfil | Licencia | Requisitos |
|---|---|---|---|---|
| **Daniela** | Argentina | Femenina, alta | MIT | 35 MB aprox.; incluye el diccionario eSpeak compartido |
| **Ald** | México | Masculina, media | MIT | 21 MB aprox.; alternativa base eSpeak |
| **Laura** | México | Femenina, alta | CC BY-NC 4.0 | Solo uso no comercial; requiere instalar antes Daniela o Ald |
| **Alejo** | Colombia | Masculina, x_high experimental | CC BY-SA 4.0 | 114 MB aprox.; requiere Daniela o Ald; modelo grande |
| **Claude** | México | Género no verificado, alta | MIT | 21 MB aprox. |

Daniela es la opción inicial recomendada para la prueba en Misiones: variante argentina, licencia MIT y tamaño moderado. Ald sirve como contraste masculino. Laura exige aceptar expresamente su licencia no comercial. Alejo es experimental y pesado; no hace falta descargarlo para la primera prueba. Claude permanece como alternativa, pero su perfil de voz no debe darse por validado sin escucha humana.

Los modelos oficiales Piper de Daniela, Ald y Claude tienen SHA-256 fijado en el catálogo nativo. Laura y Alejo también se verifican antes de instalarse; la app rechaza descargas incompletas o cuyo checksum no coincida. El paquete de Laura se atribuye a HirCoir y el de Alejo a igortamara/OpenSLR 72. No se habilitan modelos sin licencia identificable.

## Voces Android del dispositivo

La pantalla de preferencias también enumera las voces disponibles en el motor TTS de Android. Algunas pueden requerir conexión de red. Esa etiqueta se muestra en la interfaz, pero una voz que necesita Internet no es apta para la prueba offline.

Para la navegación sin conexión, RastroX solo considera disponibles voces del sistema cuyo locale sea español latinoamericano y que declaren no requerir conexión. Se excluyen el español de España, otros idiomas y las voces Android que necesiten Internet. Si el dispositivo no ofrece una voz que cumpla esas condiciones, se debe seleccionar un modelo RastroX descargado.

Una voz Android online puede servir para una escucha de muestra con conexión, pero no debe usarse como criterio de aceptación de navegación en modo avión.

## Preparación del dispositivo

1. Conectá el teléfono a Wi-Fi para la instalación inicial y abrí RastroX.
2. Entrá en **Ajustes → Voz de navegación**.
3. Descargá **Daniela** y esperá la confirmación de instalación. También puede utilizarse Ald.
4. Seleccioná explícitamente la voz instalada y usá **Probar voz**. Confirmá que la frase se escucha por el altavoz o dispositivo de audio esperado.
5. Ajustá la velocidad entre 0,75 y 1,35 si hace falta. La selección y la velocidad se guardan localmente.
6. Activá modo avión, verificá que la ubicación/GPS siga encendida y repetí la muestra. Si funciona en este estado, la prueba de síntesis offline queda confirmada en ese dispositivo.

Para instalar Laura o Alejo primero debe estar disponible el diccionario eSpeak compartido, que se instala con Daniela o Ald. La descarga de una voz no implica seleccionarla automáticamente si ya había otra voz válida guardada: revisá qué opción está marcada.

## Comportamiento en navegación

- La voz RastroX seleccionada se inicializa en el servicio Android que mantiene el GPS en primer plano.
- La síntesis VITS se ejecuta en CPU y reproduce audio PCM localmente.
- Las voces Android seleccionadas se reproducen mediante el motor TTS del sistema; para navegación offline deben ser español latinoamericano y no requerir red.
- Si el modelo seleccionado no está instalado o el motor no está listo, la aplicación informa que la voz no está disponible. El seguimiento GPS puede continuar sin audio.
- `voiceAvailable` indica que hay una voz apta/configurada según el motor. No sustituye la comprobación auditiva en el altavoz del teléfono.

## Verificación y límites

La CI valida descarga y checksum del runtime sherpa-onnx, compilación Android y pruebas unitarias. La CI no puede demostrar que una voz suene natural, que los topónimos se pronuncien correctamente o que el fabricante del teléfono mantenga el servicio GPS con la pantalla apagada.

La validación física debe comprobar, como mínimo: descarga y primera reproducción, reproducción en modo avión, pronunciación de indicaciones de giro, volumen/AudioTrack, pausa/reanudación, repetición, pantalla apagada y recuperación de la sesión. Registrar modelo de teléfono, versión de Android, voz seleccionada y si estaba activado el modo avión.

Las locuciones se conectaron al motor de navegación giro a giro de RastroX. Eso no convierte la aplicación en un navegador vehicular completo: las órdenes dependen de la geometría y de los metadatos que proporcione BRouter o el recorrido; no se anuncian carriles, semáforos ni nombres de calles que no estén presentes en esos datos.

## Licencias

- sherpa-onnx y las clases JNI adaptadas: Apache-2.0; aviso en `LICENSES/SHERPA-ONNX-APACHE-2.0.txt`.
- Daniela, Ald y Claude: MIT, con atribución del catálogo de modelos.
- Laura: CC BY-NC 4.0; uso exclusivamente no comercial y aceptación explícita.
- Alejo: CC BY-SA 4.0; respetar atribución y compartir igual.
- Los avisos y procedencia se conservan junto con el código. No redistribuir los modelos separadamente de los términos de cada licencia.
