# Vídeos promocionales (TikTok / Reels)

Vídeo vertical 1080×1920 a 30 fps, animado con HTML/SVG y grabado fotograma a fotograma con Playwright.

- `script.json` — guion: escenas (`id` igual que en `video.html`) y frases (`say` = lo que dice la voz, con la ortografía adaptada para que pronuncie bien: «yim», «Yim Rais», «pres banca»; `cap` = subtítulo, con `*palabra*` resaltada en amarillo; `pause` = silencio después).
- `voice3.py` — genera la voz de cada frase con Kokoro (voz `em_alex`, velocidad 0,94) y escribe `timing.json` (duración de cada escena y momento de cada frase).
- `audio3.py` — mezcla voz + efectos (pop, whoosh, ding…) + base rítmica que baja cuando habla la voz → `mix_raw.wav`.
- `video.html` — las escenas (`SCENES`). `cs(n)` da el segundo en que empieza la frase n de la escena, para sincronizar los remates.
- `render.mjs` — graba cada escena a `sceneN.mp4` (con `ONLY=n` solo esa escena) y escribe `list.txt`.
- `frames.mjs escena:segundo …` — capturas sueltas para revisar antes de renderizar.

## Pasos

```bash
cd marketing/video
pip install --break-system-packages kokoro-onnx soundfile
mkdir -p models && cd models
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/kokoro-v1.0.int8.onnx
curl -LO https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/voices-v1.0.bin
cd ..
python3 voice3.py && python3 audio3.py
ffmpeg -y -i mix_raw.wav -af "highpass=f=60,equalizer=f=3200:t=q:w=1.2:g=3,acompressor=threshold=-18dB:ratio=3:attack=5:release=120:makeup=2,loudnorm=I=-14:TP=-1.5:LRA=9" -ar 44100 -ac 2 mix.wav
CHROME=/usr/bin/google-chrome node render.mjs
ffmpeg -y -f concat -safe 0 -i list.txt -c copy mudo.mp4
ffmpeg -y -i mudo.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart GymRise_TikTok.mp4
```
