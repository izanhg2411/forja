import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { renameSync, writeFileSync } from 'node:fs';
const FPS = 30;
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
// uso: VIDEO=<vídeo> node render.mjs  (por defecto, gymrise); trabaja en out/<vídeo>/
const VIDEO = process.env.VIDEO || 'gymrise', OUT = `out/${VIDEO}`;
await p.goto(new URL(`./video.html?v=${VIDEO}`, import.meta.url).href);
await p.evaluate(() => window.fontsReady);
const TIMING = JSON.parse((await import('node:fs')).readFileSync(`${OUT}/timing.json`, 'utf8'));
await p.evaluate((T) => { window.TIMING = T; }, TIMING);
const scenes = await p.evaluate(() => window.SCENES);
const list = [];
for (let i = 0; i < scenes.length; i++) {
  if (process.env.ONLY && Number(process.env.ONLY) !== i) { list.push(`file 'scene${i}.mp4'`); continue; }
  const n = Math.round(TIMING[i].D * FPS);
  const tmp = `${OUT}/scene${i}.tmp.mp4`, out = `${OUT}/scene${i}.mp4`;
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', String(FPS), tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < n; f++) {
    await p.evaluate(([i, t]) => window.renderAt(i, t), [i, f / FPS]);
    const buf = await p.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
  }
  ff.stdin.end();
  const code = await new Promise((r) => ff.on('close', r));
  if (code !== 0) throw new Error('ffmpeg falló en la escena ' + i);
  renameSync(tmp, out);
  list.push(`file 'scene${i}.mp4'`);
  console.log('escena', i, scenes[i].id, n, 'fotogramas');
}
writeFileSync(`${OUT}/list.txt`, list.join('\n') + '\n');
await b.close();
