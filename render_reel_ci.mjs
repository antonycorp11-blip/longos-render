// node render_reel_ci.mjs <pagina> <outDir> [workers=4] [maxFrames=0]
// Renderiza Reels/Shorts verticais 1080x1920 (window.renderFrame(t_segundos) + window.DURACAO)
import http from 'http';
import fs from 'fs';
import path from 'path';

const pwPath = process.env.PW_MODULE || 'playwright';
const { chromium } = await import(pwPath);

const pagina = process.argv[2];
const outDir = path.resolve(process.argv[3] || 'frames');
const workers = Math.max(1, +(process.argv[4] || 4));
const maxFrames = +(process.argv[5] || 0);
const FPS = 30;

if (!pagina) {
  console.error('Uso: node render_reel_ci.mjs <pagina> <outDir> [workers] [maxFrames]');
  process.exit(1);
}

const root = path.resolve(import.meta.dirname);
fs.mkdirSync(outDir, { recursive: true });

const mime = (p) => {
  if (p.endsWith('.js') || p.endsWith('.mjs')) return 'text/javascript; charset=utf-8';
  if (p.endsWith('.json')) return 'application/json; charset=utf-8';
  if (p.endsWith('.css')) return 'text/css; charset=utf-8';
  if (p.endsWith('.png')) return 'image/png';
  if (p.endsWith('.jpg') || p.endsWith('.jpeg')) return 'image/jpeg';
  if (p.endsWith('.webp')) return 'image/webp';
  if (p.endsWith('.m4a')) return 'audio/mp4';
  if (p.endsWith('.mp3')) return 'audio/mpeg';
  return 'text/html; charset=utf-8';
};

const srv = http.createServer((req, res) => {
  const rel = decodeURIComponent((req.url || '/').split('?')[0]).replace(/^\/+/, '');
  const full = path.join(root, rel);
  if (!full.startsWith(root) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
    res.writeHead(404);
    return res.end('Not found');
  }
  res.writeHead(200, { 'Content-Type': mime(full) });
  fs.createReadStream(full).pipe(res);
}).listen(0, '127.0.0.1');

await new Promise((r) => srv.on('listening', r));
const port = srv.address().port;
const sep = pagina.includes('?') ? '&' : '?';
const url = `http://127.0.0.1:${port}/${pagina}${sep}t=0`;

const browser = await chromium.launch({
  args: [
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--no-sandbox',
    '--disable-dev-shm-usage',
  ],
});

let errors = [];

try {
  // Probe duration & canvas
  const probe = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  probe.on('pageerror', (e) => {
    console.error('PROBE PAGEERROR:', e.message);
    errors.push(e.message);
  });
  await probe.goto(url, { waitUntil: 'load', timeout: 240000 });
  await probe.waitForFunction(() => window.ready && typeof window.renderFrame === 'function', null, { timeout: 240000 });
  const info = await probe.evaluate(() => {
    const c = document.querySelector('canvas#stage, canvas#out, canvas#c, canvas');
    return {
      duracao: Number(window.DURACAO) || 0,
      total: Number(window.TOTAL) || 0,
      width: c ? c.width : 0,
      height: c ? c.height : 0,
      canvasId: c ? c.id : '',
    };
  });
  await probe.close();

  if (errors.length) throw new Error(`Page errors during probe: ${errors.join('; ')}`);
  if (!info.width || !info.height) throw new Error('Canvas não encontrado');

  const isFrameMode = info.total > 0 && !info.duracao;
  const fullTotal = isFrameMode ? info.total : Math.ceil(info.duracao * FPS);
  const totalFrames = maxFrames > 0 ? Math.min(fullTotal, maxFrames) : fullTotal;
  const shardIdx = Math.max(0, +(process.env.SHARD || 0));
  const shardCount = Math.max(1, +(process.env.SHARDS || 1));
  const perShard = Math.ceil(totalFrames / shardCount);
  const shardStart = shardIdx * perShard;
  const shardEnd = Math.min(totalFrames - 1, shardStart + perShard - 1);
  const shardTotal = Math.max(0, shardEnd - shardStart + 1);
  const nWorkers = Math.min(workers, Math.max(1, shardTotal));
  const perWorker = Math.ceil(shardTotal / nWorkers);

  console.log(`Reel ${pagina}: ${info.width}x${info.height} (#${info.canvasId}), total=${totalFrames}, shard=${shardIdx}/${shardCount} [${shardStart}..${shardEnd}] (${shardTotal} quadros), ${nWorkers} workers`);
  const t0 = Date.now();

  await Promise.all(
    Array.from({ length: nWorkers }, async (_, wi) => {
      const a = shardStart + wi * perWorker;
      const z = Math.min(shardEnd, a + perWorker - 1);
      if (a > z) return;
      const pg = await browser.newPage({ viewport: { width: info.width, height: info.height } });
      pg.on('pageerror', (e) => {
        console.error(`W${wi} PAGEERROR:`, e.message);
        errors.push(e.message);
      });
      await pg.goto(url, { waitUntil: 'load', timeout: 240000 });
      await pg.waitForFunction(() => window.ready && typeof window.renderFrame === 'function', null, { timeout: 240000 });

      for (let f = a; f <= z; f++) {
        const b64 = await pg.evaluate(({ f, isFrameMode, FPS }) => {
          window.renderFrame(isFrameMode ? f : f / FPS);
          const c = document.querySelector('canvas#stage, canvas#out, canvas#c, canvas');
          return c.toDataURL('image/jpeg', 0.92).split(',')[1];
        }, { f, isFrameMode, FPS });
        fs.writeFileSync(path.join(outDir, `f${String(f).padStart(6, '0')}.jpg`), Buffer.from(b64, 'base64'));
        if ((f - a) % 150 === 0 || f === z) {
          const done = f - a + 1;
          const spf = ((Date.now() - t0) / 1000 / done).toFixed(3);
          console.log(`[W${wi}] frame ${f}/${z} (${done}/${z - a + 1}, ${spf} s/q)`);
        }
      }
      await pg.close();
    })
  );

  if (errors.length) throw new Error(`Page errors during render: ${errors.join('; ')}`);
  console.log(`Concluído: ${totalFrames} quadros em ${((Date.now() - t0) / 1000).toFixed(1)}s`);
} finally {
  await browser.close();
  srv.close();
}
