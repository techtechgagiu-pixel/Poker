// Server local: rulează același worker.js, cu fișierele din public/ și cererile în memorie. node fructe/dev.mjs [port]
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import worker from './worker.js';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public'), port = Number(process.argv[2]) || 8788;
export const cereri = new Map();
const env = {
  SITE: { async get(k, opt) { const f = path.join(root, k); if (!f.startsWith(root) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return null; const b = fs.readFileSync(f), e = `"${crypto.createHash('md5').update(b).digest('hex')}"`; return opt?.onlyIf?.get?.('if-none-match') === e ? { httpEtag: e } : { httpEtag: e, body: b }; } },
  COMENZI: { async put(k, v) { cereri.set(k, v); console.log('CERERE', k, v); } },
};
http.createServer(async (q, r) => {
  const b = []; for await (const c of q) b.push(c);
  const res = await worker.fetch(new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: q.headers, body: b.length ? Buffer.concat(b) : undefined }), env);
  const h = Object.fromEntries(res.headers); delete h['strict-transport-security']; r.writeHead(res.status, h); r.end(Buffer.from(await res.arrayBuffer()));
}).listen(port, () => console.log(`http://localhost:${port}`));
