// Publică pe Cloudflare Pages: fișierele statice merg în R2, iar worker.js le servește.
// Rulare: NODE_USE_ENV_PROXY=1 node fructe/deploy.mjs [folder] [--prefix=ref/] [--no-worker]
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || '098f56d02919a4483e25f22cd111e7a3';
const PROJECT = 'beafructe', BUCKET = 'beafructe', KV_TITLE = 'beafructe-comenzi';
const API = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}`;
const auth = process.env.CLOUDFLARE_API_TOKEN ? { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` } : {};
const args = process.argv.slice(2);
const prefix = (args.find(a => a.startsWith('--prefix=')) || '').slice(9);
const root = path.resolve(args.find(a => !a.startsWith('--')) || path.join(HERE, 'public'));

async function cf(method, url, body, headers = {}, okCodes = []) {
  for (let i = 0; ; i++) {
    const r = await fetch(API + url, { method, headers: { ...auth, ...headers }, body });
    const j = await r.json().catch(() => ({}));
    if (r.ok && j.success !== false) return j.result;
    if (okCodes.includes(j.errors?.[0]?.code)) return null;
    if (i < 3 && (r.status >= 500 || r.status === 429)) { await new Promise(s => setTimeout(s, 1500 * 2 ** i)); continue; }
    throw new Error(`${method} ${url} -> ${r.status} ${JSON.stringify(j.errors || j).slice(0, 400)}`);
  }
}
const json = o => [JSON.stringify(o), { 'Content-Type': 'application/json' }];
const TYPES = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2' };

await cf('POST', '/r2/buckets', ...json({ name: BUCKET }), [10004]);

// 1. fișiere -> R2 (doar cele schimbate)
const manifestFile = path.join(HERE, '.deploy-manifest.json');
const known = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile)) : {};
const files = fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.join(e.parentPath, e.name));
const todo = files.map(f => ({ f, key: prefix + path.relative(root, f).split(path.sep).join('/'), buf: fs.readFileSync(f) }))
  .map(o => ({ ...o, hash: crypto.createHash('sha1').update(o.buf).digest('hex') })).filter(o => known[o.key] !== o.hash);
let n = 0;
await Promise.all(Array.from({ length: 8 }, async () => {
  while (n < todo.length) {
    const o = todo[n++];
    await cf('PUT', `/r2/buckets/${BUCKET}/objects/${o.key.split('/').map(encodeURIComponent).join('/')}`, o.buf, { 'Content-Type': TYPES[o.key.split('.').pop()] || 'application/octet-stream' });
    known[o.key] = o.hash;
  }
}));
fs.writeFileSync(manifestFile, JSON.stringify(known, null, 1));
console.log(`R2: ${todo.length} fișiere noi din ${files.length}`);

if (!args.includes('--no-worker')) {
  // 2. KV pentru cereri + legături pe proiect
  const spaces = await cf('GET', '/storage/kv/namespaces?per_page=100');
  const kv = spaces.find(s => s.title === KV_TITLE) || await cf('POST', '/storage/kv/namespaces', ...json({ title: KV_TITLE }));
  const conf = { r2_buckets: { SITE: { name: BUCKET } }, kv_namespaces: { COMENZI: { namespace_id: kv.id } }, compatibility_date: '2026-01-15' };
  await cf('PATCH', `/pages/projects/${PROJECT}`, ...json({ deployment_configs: { production: conf, preview: conf } }));

  // 3. worker-ul
  const inner = new FormData();
  inner.set('metadata', JSON.stringify({ main_module: 'worker.js', compatibility_date: '2026-01-15' }));
  inner.set('worker.js', new File([fs.readFileSync(path.join(HERE, 'worker.js'))], 'worker.js', { type: 'application/javascript+module' }));
  const packed = new Response(inner);
  const form = new FormData();
  form.set('manifest', '{}');
  form.set('branch', 'main');
  form.set('_worker.bundle', new File([await packed.arrayBuffer()], '_worker.bundle', { type: packed.headers.get('content-type') }));
  const d = await cf('POST', `/pages/projects/${PROJECT}/deployments`, form);
  let s = d.latest_stage;
  for (let i = 0; i < 30 && !(s.name === 'deploy' && s.status !== 'active' && s.status !== 'idle'); i++) {
    await new Promise(r => setTimeout(r, 1500));
    s = (await cf('GET', `/pages/projects/${PROJECT}/deployments/${d.id}`)).latest_stage;
  }
  console.log('Pages:', s.name, s.status, `https://${PROJECT}.pages.dev`);
}
