import { chromium } from 'playwright';
import fs from 'fs';
// node render.mjs <out-dir> all <frame-count>   (scene served on 127.0.0.1:8766)
const [outDir, ...ts] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
p.on('console', (m) => console.log('[page]', m.text()));
p.on('pageerror', (e) => console.log('[err]', e.message));
await p.goto(`http://127.0.0.1:8766/scene.html?ss=2`);
await p.waitForFunction(() => window.ready === true, null, { timeout: 120000 });
let frames = ts;
if (ts[0] === 'all') { const n = +ts[1]; frames = Array.from({ length: n }, (_, i) => String(i / n)); }
let i = 0;
for (const t of frames) {
  const url = await p.evaluate((t) => window.renderAt(+t), t);
  fs.writeFileSync(`${outDir}/f${String(i).padStart(4, '0')}.png`, Buffer.from(url.split(',')[1], 'base64'));
  i++;
}
await b.close();
console.log('rendered', i);
