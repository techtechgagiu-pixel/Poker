// Fructé: servește fișierele din R2 (SITE) și salvează cererile din formular în KV (COMENZI).
const TIP = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8', xml: 'application/xml; charset=utf-8' };
const SIGURANTA = {
  'strict-transport-security': 'max-age=31536000; includeSubDomains', 'x-content-type-options': 'nosniff', 'x-frame-options': 'SAMEORIGIN',
  'referrer-policy': 'strict-origin-when-cross-origin', 'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()', 'cross-origin-opener-policy': 'same-origin',
  'content-security-policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'self'",
};
const AROME = ['peach', 'tropical', 'cherry', 'straw', 'apple', 'mango'], PENTRU = ['Acasă', 'Hotel sau restaurant', 'Sală de fitness', 'Cafenea', 'Magazin'];
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...SIGURANTA, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const text = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, max) : '';

async function comanda(req, env, url) {
  if (req.method !== 'POST') return json({ eroare: 'Metodă nepermisă.' }, 405);
  const de = req.headers.get('origin'); if (de && de !== url.origin) return json({ eroare: 'Cerere respinsă.' }, 403);
  if (Number(req.headers.get('content-length') || 0) > 8000) return json({ eroare: 'Mesajul e prea lung.' }, 413);
  let d; try { const t = await req.text(); if (t.length > 8000) throw 0; d = JSON.parse(t); } catch { return json({ eroare: 'Cererea nu poate fi citită.' }, 400); }
  if (!d || typeof d !== 'object') return json({ eroare: 'Cererea nu poate fi citită.' }, 400);
  if (d.site) return json({ ok: true }); // robot
  const nume = text(d.nume, 80), contact = text(d.contact, 120), mesaj = text(d.mesaj, 1000), pentru = PENTRU.includes(d.pentru) ? d.pentru : PENTRU[0];
  const lada = {}; for (const a of AROME) { const n = Math.floor(Number(d.lada?.[a])); if (n > 0) lada[a] = Math.min(n, 999); }
  if (!nume || !(/^\S+@\S+\.\S{2,}$/.test(contact) || contact.replace(/\D/g, '').length >= 9)) return json({ eroare: 'Completează numele și un telefon sau e-mail valid.' }, 400);
  if (!Object.keys(lada).length) return json({ eroare: 'Lada e goală. Adaugă cel puțin o sticlă.' }, 400);
  if (d.acord !== true) return json({ eroare: 'Bifează acordul, ca să te putem contacta.' }, 400);
  const primit = new Date().toISOString();
  await env.COMENZI.put(`${primit}-${crypto.randomUUID().slice(0, 8)}`, JSON.stringify({ primit, nume, contact, pentru, lada, mesaj }, null, 2), { expirationTtl: 365 * 86400 });
  return json({ ok: true });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/comanda') return comanda(req, env, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405, headers: SIGURANTA });
    let cale; try { cale = decodeURIComponent(url.pathname).slice(1); } catch { cale = '404.html'; }
    cale ||= 'index.html'; if (!cale.includes('.')) cale = cale.replace(/\/$/, '') + '.html';
    let status = 200, o = await env.SITE.get(cale, { onlyIf: req.headers });
    if (!o) { status = 404; cale = '404.html'; o = await env.SITE.get(cale); if (!o) return new Response('404', { status, headers: SIGURANTA }); }
    const ext = cale.split('.').pop(), h = new Headers(SIGURANTA);
    h.set('content-type', TIP[ext] || 'application/octet-stream'); h.set('etag', o.httpEtag);
    h.set('cache-control', ext === 'woff2' ? 'public, max-age=31536000, immutable' : ['webp', 'png', 'jpg', 'svg'].includes(ext) ? 'public, max-age=86400, stale-while-revalidate=604800' : 'public, max-age=0, must-revalidate');
    if (status === 200 && !('body' in o && o.body)) return new Response(null, { status: 304, headers: h });
    return new Response(req.method === 'HEAD' ? null : o.body, { status, headers: h });
  },
};
