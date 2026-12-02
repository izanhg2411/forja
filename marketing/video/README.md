# Vídeos promocionales (TikTok / Reels)

Vídeo vertical 1080×1920 a 30 fps, animado con HTML/SVG y grabado fotograma a fotograma con Playwright.

Cada vídeo tiene un nombre corto (`gymrise` es el primero, `rangos` el segundo) y dos archivos:

- `guiones/<vídeo>.json` — guion: escenas (`id` igual que en las escenas, `d` = duración de diseño en segundos) y frases (`say` = lo que dice la voz, con la ortografía adaptada para que pronuncie bien: «yim», «Yim Rais», «pres banca»; `cap` = subtítulo, con `*palabra*` resaltada en amarillo; `pause` = silencio después; opcionales, `voice` y `speed` para que esa frase la diga otra voz: `em_alex` narrador, `em_santa` chico, `ef_dora` chica). Opcional, `sfx`: efectos `[tipo, frase, desfase]` (frase −1 = inicio de la escena; tipos: `pop`, `tick`, `thud`, `chord`, `ding`, `dingh`, `sad`, `up0`…`up6`, `chordend`).
- `escenas/<vídeo>.js` — las escenas (`window.SCENES_DEF`). Usan las piezas de `video.html`: `person()`, `room()`, `phone()`, `badge()`, `flame()`, `logo()`, `caption()`… `cs(n)` da el segundo en que empieza la frase n de la escena, para sincronizar los remates.

Herramientas comunes (todas reciben el nombre del vídeo y escriben en `out/<vídeo>/`, que no se sube a git):

- `video.html?v=<vídeo>` — dibuja las escenas a 1080×1920. Las fuentes están en `fuentes/` (licencia OFL).
- `voice3.py <vídeo>` — voz de cada frase con Kokoro (voz `em_alex`, velocidad 0,94) y `timing.json`.
- `audio3.py <vídeo>` — mezcla voz + efectos + base rítmica que baja cuando habla la voz → `mix_raw.wav`.
- `VIDEO=<vídeo> node render.mjs` — graba cada escena (con `ONLY=n`, solo esa) y escribe `list.txt`.
- `VIDEO=<vídeo> node frames.mjs escena:segundo …` — capturas sueltas en `out/<vídeo>/frames/` para revisar antes de renderizar.

## Voz más viva (vídeos 2, 4 y 6, versión 2)

Los vídeos `rangos`, `racha` y `piernas` se rehicieron con una voz más rápida, algo más aguda, con la mitad de pausas y exclamaciones en los remates cortos (los que llevan `"calm": true` en el guion se quedan en seco):

```bash
SPEED=1.12 PITCH=1.09 PAUSE=0.5 MINLEN=0.7 BANG=1 python3 voice3.py rangos
```

Probado y descartado: Chatterbox (en español no se entiende).

## Pasos

```bash
cd marketing/video
pip install --break-system-packages kokoro-onnx soundfile
mkdir -p models && cd models
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd ..
V=rangos   # o gymrise, o el vídeo que toque
python3 voice3.py $V && python3 audio3.py $V
VIDEO=$V node frames.mjs 1:2 4:3   # revisa las capturas antes de seguir
cd out/$V && ffmpeg -y -i mix_raw.wav -af "highpass=f=60,equalizer=f=3200:t=q:w=1.2:g=3,acompressor=threshold=-18dB:ratio=3:attack=5:release=120:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=9" -ar 44100 -ac 2 mix.wav
cd ../.. && VIDEO=$V CHROME=/usr/bin/google-chrome node render.mjs
cd out/$V && ffmpeg -y -f concat -safe 0 -i list.txt -c copy mudo.mp4
ffmpeg -y -i mudo.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart GymRise_TikTok_$V.mp4
```
