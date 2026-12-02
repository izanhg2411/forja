import { chromium } from 'playwright';
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
// uso: VIDEO=<vídeo> node frames.mjs  (por defecto, gymrise); trabaja en out/<vídeo>/
const VIDEO = process.env.VIDEO || 'gymrise', OUT = `out/${VIDEO}`;
await p.goto(new URL(`./video.html?v=${VIDEO}`, import.meta.url).href);
await p.evaluate(() => window.fontsReady);
const TIMING = JSON.parse((await import('node:fs')).readFileSync(`${OUT}/timing.json`, 'utf8'));
await p.evaluate((T) => { window.TIMING = T; }, TIMING);
const scenes = await p.evaluate(() => window.SCENES);
(await import('node:fs')).mkdirSync(`${OUT}/frames`, { recursive: true });
const picks = process.argv.slice(2).map((x) => x.split(':').map(Number));
for (const [i, t] of picks) {
  await p.evaluate(([i, t]) => window.renderAt(i, t), [i, t]);
  await p.screenshot({ path: `${OUT}/frames/${i}_${t}.jpg`, type: 'jpeg', quality: 80 });
}
console.log(scenes.map((s) => s.id).join(','), errs);
await b.close();
