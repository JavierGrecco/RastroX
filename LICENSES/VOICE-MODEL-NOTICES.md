# Avisos de modelos de voz

Los pesos de los modelos se descargan directamente de sus repositorios de origen; no se incluyen en el APK ni se almacenan en este repositorio. La licencia de los pesos es independiente de la licencia del runtime sherpa-onnx.

| Voz | Origen | Licencia indicada por la ficha del modelo | Condición / atribución |
|---|---|---|---|
| Daniela (es_AR, high) | [PiperHub — Daniela Spanish AR](https://piperhub.org/es/model/daniela-spanish-ar-high/) y paquete [sherpa-onnx TTS models](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) | MIT | Descargar del paquete oficial `vits-piper-es_AR-daniela-high-int8.tar.bz2` |
| Ald (es_MX, medium) | [PiperHub — Ald Spanish MX](https://piperhub.org/es/model/ald-spanish-mx-medium/) y paquete [sherpa-onnx TTS models](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) | MIT | Descargar del paquete oficial `vits-piper-es_MX-ald-medium-int8.tar.bz2` |
| Claude (es_MX, high) | [PiperHub — Claude Spanish MX](https://piperhub.org/es/model/claude-spanish-mx-high-piper-voices/) y paquete [sherpa-onnx TTS models](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) | MIT | Perfil de género pendiente de validación auditiva |
| Alejo (es-419, x_high, 114 MB) | [igortamara/slr-co-male-training-piper](https://huggingface.co/datasets/igortamara/slr-co-male-training-piper) y [modelo card](https://huggingface.co/datasets/igortamara/slr-co-male-training-piper/blob/bf81351f9c32b00fbbfdf1fd55f8c39f77f462b9/MODEL_CARD) | CC BY-SA 4.0 | Voz masculina colombiana; atribuir a igortamara y OpenSLR 72, y compartir el modelo/derivados bajo CC BY-SA 4.0. Descarga opcional por su tamaño. |
| Laura (es-419, high) | [HirCoir/Piper-TTS-Laura](https://huggingface.co/HirCoir/Piper-TTS-Laura) | CC BY-NC 4.0 | Atribuir a **HirCoir**, enlazar el repositorio y limitar el uso a fines no comerciales. La descarga requiere aceptación explícita dentro de RastroX. |

## Runtime

El runtime sherpa-onnx v1.13.8 (código Java adaptado y bibliotecas nativas descargadas durante el build) está bajo Apache-2.0. El texto de licencia se incluye en [SHERPA-ONNX-APACHE-2.0.txt](SHERPA-ONNX-APACHE-2.0.txt). Las clases conservan avisos de copyright de Xiaomi Corporation.

## Política de distribución

- No copiar pesos de modelos al APK ni al repositorio.
- Mantener los orígenes, versiones y checksums fijados en el catálogo nativo.
- Mostrar el nombre de la licencia y la atribución en el selector.
- No ofrecer Laura como voz para uso comercial. El usuario debe aceptar que CC BY-NC 4.0 limita el uso a fines no comerciales.
- No etiquetar Claude como masculino hasta que el perfil se haya validado escuchando la voz.