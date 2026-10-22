import { chromium } from 'playwright';
import fs from 'fs';
const [outDir, w, h, ...ts] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => console.log('[page]', m.text()));
p.on('pageerror', (e) => console.log('[err]', e.message));
await p.goto(`http://127.0.0.1:8765/scene.html?w=${w}&h=${h}`);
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
