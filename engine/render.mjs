// Usage:
//   node render.mjs <timeline.json> <out.mp4>                 render full silent video
//   node render.mjs <timeline.json> <out.json> --physics      check every scene for clipping (props/characters through each other or the floor)
//   node render.mjs <timeline.json> <outdir> --stills 1.0,3.5 save PNG stills at given times (for checks)
// Options: --workers N (parallel browser pages, default 2)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const [tlPath, out, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const TL = JSON.parse(fs.readFileSync(tlPath, 'utf8'));
const fps = TL.fps || 30, total = Math.ceil(TL.duration * fps);

const MIME = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2', '.woff': 'font/woff' };
const server = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  const file = u === '/timeline.json' ? path.resolve(tlPath) : path.join(ROOT, u === '/' ? (TL.page || 'renderer/index.html') : u);   // explainer videos use their own page
  if (!file.startsWith(ROOT) && file !== path.resolve(tlPath)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, d) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); res.end(d); });
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/` + (process.env.RENDER_SCALE ? `?rs=${process.env.RENDER_SCALE}` : '');   // RENDER_SCALE=0.67: faster, softer 3D

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'] });
async function openPage() {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  await page.waitForFunction(() => typeof window.renderFrame === 'function', null, { timeout: 60000 }).catch(() => {});
  if (errors.length) { console.error('PAGE ERRORS:\n' + errors.join('\n')); }
  await page.evaluate(() => window.__ready);
  return { page, errors };
}
const wrap = await (async () => (await openPage()).page)();
const shoot = async (page, t) => { await page.evaluate(t => window.renderFrame(t), t); return page.locator('#wrap').screenshot({ type: 'jpeg', quality: 92 }); };

const stills = opt('--stills');
if (rest.includes('--physics')) {
  const issues = await wrap.evaluate(() => window.physicsCheck(8));
  fs.writeFileSync(out, JSON.stringify(issues, null, 1));
  const kinds = {}; for (const i of issues) kinds[i.kind] = (kinds[i.kind] || 0) + 1;
  console.log('physics issues:', issues.length, JSON.stringify(kinds));
} else if (stills) {
  fs.mkdirSync(out, { recursive: true });
  for (const t of stills.split(',').map(Number)) {
    fs.writeFileSync(path.join(out, `still_${t.toFixed(2)}.jpg`), await shoot(wrap, t));
  }
  console.log('stills written to', out);
} else {
  // Render in N parallel chunks, then join them.
  const N = Math.max(1, parseInt(opt('--workers', '2')));
  const per = Math.ceil(total / N), tmp = out + '.parts'; fs.mkdirSync(tmp, { recursive: true });
  const t0 = Date.now();
  let done = 0;
  const pages = [wrap];
  for (let i = 1; i < N; i++) pages.push((await openPage()).page);
  await Promise.all(pages.map(async (page, w) => {
    const a = w * per, b = Math.min(total, a + per); if (a >= b) return;
    const ff = spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', path.join(tmp, `p${w}.mp4`)], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = a; f < b; f++) {
      const buf = await shoot(page, f / fps);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (++done % 100 === 0) process.stdout.write(`  ${done}/${total} frames (${((Date.now() - t0) / done).toFixed(0)} ms/frame)\n`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }));
  fs.writeFileSync(path.join(tmp, 'list.txt'), pages.map((_, w) => `file 'p${w}.mp4'`).filter((_, w) => w * per < total).join('\n'));
  await new Promise((res, rej) => spawn('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'list.txt'), '-c', 'copy', out], { stdio: 'inherit' }).on('close', c => c ? rej(c) : res()));
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`rendered ${total} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s -> ${out}`);
}
await browser.close(); server.close();
