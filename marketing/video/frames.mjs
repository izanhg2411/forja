import { chromium } from 'playwright';
const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}) });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto(new URL('./video.html', import.meta.url).href);
await p.evaluate(() => document.fonts.ready);
const TIMING = JSON.parse((await import('node:fs')).readFileSync('timing.json', 'utf8'));
await p.evaluate((T) => { window.TIMING = T; }, TIMING);
const scenes = await p.evaluate(() => window.SCENES);
const picks = process.argv.slice(2).map((x) => x.split(':').map(Number));
for (const [i, t] of picks) {
  await p.evaluate(([i, t]) => window.renderAt(i, t), [i, t]);
  await p.screenshot({ path: `/tmp/pf_${i}_${t}.jpg`, type: 'jpeg', quality: 80 });
}
console.log(scenes.map((s) => s.id).join(','), errs);
await b.close();
