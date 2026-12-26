// Scena de început: hero-ul din poză, lichidul care urcă, gama de arome și cele trei înghițituri.
// Totul depinde de s = câte ecrane s-au derulat în interiorul secțiunii.
import { AROME } from './date.js';
import { Lichid } from './lichid.js';

const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pas = (s, a, b) => { const t = clamp((s - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

const GAMA0 = 1.45, PAS = .7, GAMA1 = GAMA0 + PAS * AROME.length;       // 1.45 … 5.65
const PLIN = GAMA1 + .55, GURI = [[PLIN + .15, PLIN + .38], [PLIN + .52, PLIN + .75], [PLIN + .89, PLIN + 1.14]];
export const POZITII = Object.fromEntries(AROME.map((a, i) => [a.id, GAMA0 + PAS * (i + .5)]));

export function porneste({ laAroma }) {
  const sectiune = $('acasa'), plan = $('plan'), lume = $('lume'), hero = $('hero'), fond = $('fond'), guri = $('guri'), gamaUi = $('gama-ui'), eticheta = $('eticheta');
  const nume = $('nume');
  const lichid = new Lichid($('spate'), $('fata')); if (calm) lichid.amp = 0;
  lichid.colour(AROME[0], true);
  let W = 1, H = 1, mic = false, s = 0, sTinta = 0, activ = 0, dpr = 1, mouse = { x: 0, y: 0, fx: 0, fy: 0 };
  const S = {};

  // ---------- obiecte ----------
  const corpuri = [];
  const corp = (src, o) => {
    const el = new Image(); el.src = `/img/${src}.webp`; el.alt = o.alt || ''; el.draggable = false; el.decoding = 'async'; if (o.cls) el.className = o.cls;
    if (o.srcset) { el.srcset = o.srcset; el.sizes = '(max-width:760px) 17vh, 24vh'; if (o.i > 3) el.fetchPriority = 'low'; }
    lume.append(el);
    const c = { el, src, x: 0, y: 0, vx: 0, vy: 0, r: 0, vr: 0, k: 1, w: 10, h: 10, asp: 1, gata: false, cade: false, sub: .6, z: 3, ...o };
    const ok = () => { c.asp = el.naturalWidth / el.naturalHeight; c.gata = true; c.nou = true; asaza(); };
    el.complete && el.naturalWidth ? ok() : (el.onload = ok);
    corpuri.push(c); return c;
  };
  const sticle = AROME.map((a, i) => corp('sticla-' + a.id, { fel: 'sticla', i, cls: 'st', alt: i < 4 ? `Sticlă Fructé ${a.nume.join(' ')}` : '', sub: .47, z: 3, srcset: `/img/sticla-${a.id}-s.webp 236w, /img/sticla-${a.id}.webp 470w` }));

  // fructele de pe masă, așezate ca în poză: [imagine, sticlă de reper, decalaj x în lățimi, adâncime pe masă, înălțime, z, rotire]
  const MASA = [
    ['ananas', 0, -.62, .5, .76, 1, -4], ['frunze', 0, -1.5, .16, .3, 2, -96], ['piersica', 0, -1.06, .22, .33, 4, 0], ['piersica-jum', 0, -.56, -.12, .31, 6, 4],
    ['mango-jum', 0, .55, .62, .25, 1, 0], ['cirese', 2, -.53, -.12, .26, 6, 0], ['capsuna-jum', 3, -.36, -.16, .27, 6, -8], ['kiwi', 3, .4, -.1, .28, 7, 0], ['frunze', 3, .9, .34, .27, 2, 52],
  ].map(([src, la, dx, ad, inalt, z, rot], n) => corp(src, { fel: 'masa', la, dx, ad, inalt, z, rot, umbra: true, sub: .55 + .1 * (n % 3) }));
  sticle.slice(0, 4).forEach(c => { c.umbra = true; });
  for (const c of corpuri) if (c.umbra) { c.um = document.createElement('i'); $('umbre').append(c.um); }

  // bucățile care plutesc în fiecare aromă: x, tip (supr/adânc), mărime, z
  const LOCURI = [[.045, 0, .17, 5], [.285, .2, .1, 2], [.375, .5, .12, 5], [.8, .2, .13, 2], [.64, .52, .085, 5], [.962, 0, .17, 5], [.885, .42, .11, 2], [1.0, .86, .42, 7]];
  const LOCURI_MIC = [[.1, 0, .1, 5], [.27, 0, .065, 2], [.76, 0, .075, 2], [.93, 0, .11, 5], [.14, .36, .07, 2]];
  const bucati = AROME.map(() => null);
  const faBucati = i => bucati[i] ||= AROME[i].fructe.map((src, n) => corp(src, { fel: 'bucata', i, n, z: 3, sub: .55 + .13 * ((n * 7) % 4) / 3, rot: (n * 73) % 50 - 25 }));
  // ce rămâne plutind la cele trei înghițituri
  const RESTX = [.05, .15, .26, .345, .47, .555, .665, .745, .87, .96], RESTD = [0, .34, .1, .62, 0, .28, .06, .5, .16, .4], RESTM = [1.25, .7, .95, 1, .72, 1.1, .85, .9, 1.05, 1.3];
  const REST = ['piersica-felie', 'cireasa', 'mango-cub', 'kiwi-felie', 'capsuna-jum', 'ananas-felie', 'mar-felie', 'passion', 'cirese', 'piersica-jum'];
  let rest = null; const faRest = () => rest ||= REST.map((src, n) => corp(src, { fel: 'rest', n, z: n % 3 ? 5 : 2, sub: .5 + .05 * (n % 4), rot: (n * 61) % 70 - 35 }));

  // ---------- nume și raft ----------
    AROME.forEach(a => { const p = document.createElement('p'); p.innerHTML = `<span>${a.nume[0]}</span><span>${a.nume[1]}</span>`; p.style.color = a.n; nume.append(p); });

  // ---------- așezare ----------
  function asaza() {
    if (W < 2) return;
    const banda = $('banda').offsetHeight, hh = H - banda, plateH = Math.max(hh, W / 1.7778) * 1.04, masa = plateH * .256;
    const faza = hh - masa * .34, asp = .387;
    hero.style.setProperty('--banda', banda + 'px');
    const et = clamp(W * .118, 130, 214); eticheta.style.setProperty('--et', et + 'px');
    let bh, x4, pasX;
    if (mic) {
      const tx = hero.querySelector('.hero-text'), sus = tx.offsetTop + tx.offsetHeight + 14;
      bh = clamp(faza - sus, 120, Math.min(H * .44, (W - 14) / (3.62 * asp))); const bw = bh * asp; pasX = (W - 16 - bw) / 3; x4 = W - 8 - bw / 2;
    } else {
      const loc = W * .615 - et * .9 - W * .02; bh = Math.min(faza - 92, H * .64, loc / (4.06 * asp)); const bw = bh * asp; pasX = bw * 1.02; x4 = W - et * .92 - W * .035 - bw / 2;
    }
    eticheta.style.setProperty('--et-sus', (Math.min(0, H * .5 - et * 2.836)) + 'px');
    S.h = mic ? Math.min(H * .43, W * 1.05) : H * .6; S.w = S.h * asp; S.y = mic ? .575 : .53;
    plan.style.setProperty('--gol', S.w / 2 + W * .012 + 'px'); plan.style.setProperty('--linie', S.y * 100 + '%');
    // numele încap mereu lângă sticlă, oricât de lungi ar fi
    for (const p of nume.children) { p.style.fontSize = ''; const lat = Math.max(...[...p.children].map(x => x.offsetWidth)), loc = mic ? W - 24 : W / 2 - S.w / 2 - W * .012 - W * .082; if (!mic) { if (lat > loc) p.style.fontSize = `calc(1em * ${loc / lat})`; } else { let l = 0; for (const x of p.children) { x.style.width = 'max-content'; l = Math.max(l, x.offsetWidth); x.style.width = ''; } if (l > loc) p.style.fontSize = `calc(1em * ${loc / l})`; } }
    for (const c of corpuri) {
      if (c.fel === 'sticla') { c.h = S.h; c.w = S.h * c.asp; if (c.i < 4) { c.k0 = bh / S.h; c.hx = x4 - pasX * (3 - c.i); c.hy = faza + (c.i % 2 ? 2 : 0) - bh / 2; } }
      else if (c.fel === 'masa') {
        const b = bh * asp; c.h = bh * c.inalt; if (c.asp > 1.05) c.h /= c.asp; c.w = c.h * c.asp; c.k0 = 1;
        c.hx = x4 - pasX * (3 - c.la) + c.dx * (c.la === 0 && c.dx > 0 ? pasX : b); c.hy = faza - masa * c.ad * .62 + masa * .03 - c.h / 2;
      } else {
        const L = c.fel === 'bucata' ? (mic ? LOCURI_MIC : LOCURI)[c.n] : null;
        c.fara = c.fel === 'bucata' && !L;
        const m = c.fel === 'bucata' ? (L ? L[2] : .1) : (mic ? .085 : .14) * RESTM[c.n];
        c.h = H * m; if (c.asp > 1.05) c.h /= c.asp; c.w = c.h * c.asp; c.k0 = 1; if (L) c.z = L[3];
      }
      const st = c.el.style; st.width = c.w + 'px'; st.height = c.h + 'px'; st.zIndex = c.z;
      st.filter = c.fel === 'bucata' && c.h > H * .33 / Math.max(1, c.asp) && !mic ? 'blur(5px)' : '';
      if (c.um) { const lat = c.w * (c.k0 || 1) * (c.fel === 'sticla' ? 1.22 : 1.12); c.um.style.width = lat + 'px'; c.um.style.height = lat * (c.fel === 'sticla' ? .2 : .24) + 'px'; }
      if (c.nou && c.gata) { c.nou = false; if (c.hx !== undefined && s < .8) { c.x = c.hx; c.y = c.hy; c.k = c.k0; c.prins0 = true; } else { c.x = W * (c.fel === 'sticla' ? .5 : Math.random()); c.y = H * 1.5; c.k = c.fel === 'sticla' ? 1 : .8; } }
    }
  }
  function masoara() {
    W = plan.clientWidth; H = plan.clientHeight; mic = W <= 760 || W / H < .9; dpr = devicePixelRatio;
    lichid.resize(W, H); corpuri.forEach(c => { c.prins0 = false; }); asaza();
    if (sAcum() < .05) corpuri.forEach(c => { if (c.hx !== undefined) { c.x = c.hx; c.y = c.hy; c.k = c.k0; c.r = c.rot || 0; } });
  }
  const sAcum = () => clamp(-sectiune.getBoundingClientRect().top / H, 0, sectiune.offsetHeight / H - 1);

  // ---------- nivelul lichidului (fracție din ecran) ----------
  function nivel(s) {
    const g = 1 - S.y;
    if (s < GAMA0) return s < 1.08 ? lerp(-.03, 1.13, pas(s, .02, 1.0)) : lerp(1.13, g, pas(s, 1.08, GAMA0));
    if (s < GAMA1) return g;
    if (s < GURI[0][0]) return lerp(g, 1.13, pas(s, GAMA1, PLIN));
    const p = [1.13, mic ? .62 : .625, mic ? .345 : .345, .05];
    return s < GURI[1][0] ? lerp(p[0], p[1], pas(s, ...GURI[0])) : s < GURI[2][0] ? lerp(p[1], p[2], pas(s, ...GURI[1])) : lerp(p[2], p[3], pas(s, ...GURI[2]));
  }

  // ---------- stropi ----------
  const stropi = Array.from({ length: calm ? 0 : 22 }, () => { const el = document.createElement('i'); $('stropi').append(el); return { el, viu: false }; });
  function stropeste(x, putere) {
    let n = Math.round(clamp(putere / 90, 2, 9));
    for (const p of stropi) { if (!n) break; if (p.viu) continue; n--; Object.assign(p, { viu: true, x: x + (Math.random() - .5) * 60, y: lichid.at(x), vx: (Math.random() - .5) * 420, vy: -(200 + Math.random() * putere), m: .4 + Math.random() * .9 }); p.el.style.visibility = 'visible'; }
  }
  const plescait = (x, f) => { if (calm) return; lichid.splash(x, f); lichid.stir = Math.min(1, lichid.stir + Math.abs(f) / 1500); stropeste(x, Math.abs(f)); };

  // ---------- mutat sticla cu mâna ----------
  let prins = null, trasa = false;
  sticle.forEach(c => {
    c.el.addEventListener('pointerdown', e => {
      if (c.i !== activ || s < GAMA0 - .1 || s > GAMA1) { if (s < .7 && c.i < 4) document.location.hash = AROME[c.i].id; return; }
      prins = { c, id: e.pointerId, dx: e.clientX - c.x, dy: e.clientY - c.y, x: c.x, y: c.y, touch: e.pointerType === 'touch' }; c.el.setPointerCapture(e.pointerId); c.el.classList.add('prins'); if (!prins.touch) e.preventDefault();
    });
    c.el.addEventListener('pointermove', e => { if (prins?.id !== e.pointerId) return; prins.x = e.clientX - prins.dx; prins.y = prins.touch ? c.y : e.clientY - prins.dy; if (!trasa && Math.hypot(prins.x - W / 2, prins.y - c.y) > 60) { trasa = true; $('trage').classList.add('gata'); } });
    const lasa = e => { if (prins?.id !== e.pointerId) return; c.el.classList.remove('prins'); if (c.y < lichid.at(c.x) - c.h * .35) c.cade = true; prins = null; };
    c.el.addEventListener('pointerup', lasa); c.el.addEventListener('pointercancel', lasa);
  });
  if (matchMedia('(pointer:fine)').matches && !calm) plan.addEventListener('pointermove', e => {
    mouse.x = e.clientX / W - .5; mouse.y = e.clientY / H - .5;
    if (Math.abs(e.clientY - lichid.at(e.clientX)) < 34 && Math.abs(e.movementX) + Math.abs(e.movementY) < 160) lichid.splash(e.clientX, clamp(e.movementY * 5 + Math.abs(e.movementX) * 1.6, -120, 120), 1.4);
    const b = eticheta.getBoundingClientRect(); if (e.clientX > b.left && e.clientX < b.right && e.clientY < b.bottom) pendul.v -= clamp(e.movementX, -40, 40) * .9;
  });
  const pendul = { a: calm ? 0 : -5, v: 0 };

  // ---------- pas de animație ----------
  function tinteste(c, dt) {
    const supr = lichid.at(c.x), inHero = s < .82, inGama = s >= .82 && s < GAMA1 + .12, inGuri = s > GAMA1 + .3;
    let tx = c.x, ty = H + c.h * .75 * c.k, tk = c.k0 ?? 1, moale = false, activa = false;
    const plutire = lichid.at(c.x) - c.h * c.k * (.5 - c.sub);
    if ((c.fel === 'masa' || (c.fel === 'sticla' && c.i < 4)) && inHero) {
      activa = true; tx = c.hx; ty = Math.min(c.hy, Math.max(plutire, H * (.36 + .05 * ((c.i ?? c.la) % 3)))); tk = c.k0;
      if (ty >= c.hy - .5) { // stă pe masă, exact ca în poză
        if (c.prins0 || Math.hypot(c.x - c.hx, c.y - c.hy) < 1.5) { c.prins0 = true; c.x = c.hx; c.y = c.hy; c.k = c.k0; c.r = c.rot || 0; c.vx = c.vy = c.vr = 0; return; }
      } else { if (c.prins0) { c.prins0 = false; c.vr = (c.hx % 2 ? 1 : -1) * 14; } moale = true; }
    } else if (c.fel === 'sticla') {
      tk = 1; if (inGama && c.i === activ) { activa = true; moale = true; tx = W / 2; const sus = lichid.at(c.x) - c.h * (.5 - c.sub); ty = s < GAMA0 ? Math.max(sus, H * S.y - c.h * (.5 - c.sub)) : sus; }
      else tx = c.x;
    } else if (c.fel === 'bucata' && !c.fara && inGama && c.i === activ) {
      activa = true; moale = true; const L = (mic ? LOCURI_MIC : LOCURI)[c.n]; tx = L[0] * W + Math.sin(lichid.t * .35 + c.n * 2) * W * .008;
      ty = L[1] ? H * S.y + (H * (1 - S.y)) * L[1] + Math.sin(lichid.t * .7 + c.n) * 9 : lichid.at(c.x) - c.h * (.5 - c.sub);
    } else if (c.fel === 'rest' && inGuri) {
      activa = true; moale = true; const sup = lichid.at(c.x); tx = W * RESTX[c.n] + Math.sin(lichid.t * .3 + c.n) * 14; ty = clamp(sup + c.h * .2 + RESTD[c.n] * Math.max(0, H - sup), H * .16, H - c.h * .4);
    }
    if (activa && !c.eActiva && (c.fel === 'bucata') && !calm) { // intră: unele cad de sus, altele urcă din adânc
      c.x = tx; c.vx = 0; if (c.n % 2 === 0 && s > GAMA0) { c.y = -c.h - c.n * 70; c.vy = 0; c.cade = true; } else { c.y = H + c.h * (1 + c.n * .2); c.vy = -300; }
    }
    if (activa && !c.eActiva && c.fel !== 'bucata' && c.y > H) { c.x = tx; c.vy = -700; }
    c.eActiva = activa;
    if (calm) { c.x = tx; c.y = ty; c.k = tk; c.r = c.fel === 'sticla' ? 0 : (c.rot || 0); return; }

    const tinut = prins?.c === c; let kx = 16, cx = 6.5, ky = 26, cy = 4.6;
    if (tinut) { tx = prins.x; ty = prins.y; kx = ky = 190; cx = cy = 20; }
    if (!activa) { ky = 7; cy = 4.2; }
    if (c.cade && !tinut) { c.vy += 2600 * dt; c.vx *= .995; if (c.y + c.h * c.k * .3 > supr) { c.cade = false; plescait(c.x, clamp(c.vy * .34 * Math.sqrt(c.h / H * 3), 90, 620)); c.vy *= .42; } }
    else {
      const inainte = c.y - c.h * .2 < supr;
      c.vy += ((ty - c.y) * ky - c.vy * cy) * dt; c.vx += ((tx - c.x) * kx - c.vx * cx) * dt;
      const acum = c.y + c.vy * dt - c.h * .2 < supr;
      if (inainte !== acum && Math.abs(c.vy) > 260 && c.y > 0 && c.y < H) plescait(c.x, c.vy * .22);
    }
    c.vx = clamp(c.vx, -3200, 3200); c.vy = clamp(c.vy, -3200, 3200);
    c.x += c.vx * dt; c.y += c.vy * dt; c.k += (tk - c.k) * Math.min(1, dt * 5);
    if (tinut) lichid.stir = Math.min(1, lichid.stir + Math.hypot(c.vx, c.vy) / 5200 * dt * 6);
    const panta = moale ? Math.atan(lichid.slope(c.x)) * 57 * (c.fel === 'sticla' ? .7 : 1.3) : 0;
    const tr = (c.fel === 'sticla' ? 0 : c.rot || 0) + panta + clamp(c.vx * .022, -34, 34) + (moale ? Math.sin(lichid.t * .9 + (c.n ?? c.i ?? 0) * 1.7) * (c.fel === 'sticla' ? 1.6 : 5) : 0);
    c.vr += ((tr - c.r) * 34 - c.vr * 6) * dt; c.r += c.vr * dt;
  }

  let sVechi = 0, ultim = 0, treapta = -1, ruleaza = false;
  function cadru(t) {
    if (!ruleaza) return; requestAnimationFrame(cadru);
    const dt = Math.min(.033, (t - ultim) / 1000 || .016); ultim = t;
    sTinta = sAcum(); s += (sTinta - s) * (calm ? 1 : 1 - Math.exp(-dt * 11)); if (Math.abs(sTinta - s) < .0004) s = sTinta;
    const vs = (s - sVechi) / dt; sVechi = s;

    const nou = clamp(Math.floor((sTinta - GAMA0) / PAS), 0, AROME.length - 1);
    if (nou !== activ) { activ = nou; faBucati(activ); faBucati(Math.min(activ + 1, 5)); lichid.colour(AROME[activ]); arata(); if (!calm) { lichid.slosh((nou % 2 ? 1 : -1) * 70); lichid.stir = 1; } }
    if (s > .45) faBucati(activ); if (s > GAMA1 - .5) faRest();

    lichid.level = H * (1 - nivel(s)); if (!calm) { lichid.slosh(clamp(vs, -3, 3) * 420 * dt); lichid.stir = Math.min(1, lichid.stir + Math.abs(vs) * dt * .5); }
    const tr = GURI.findIndex(([a, b]) => s > a && s < b); if (tr !== treapta) { treapta = tr; if (tr >= 0 && !calm) { lichid.slosh(tr % 2 ? 150 : -150); lichid.stir = 1; } }
    lichid.step(dt);

    // ce se vede sub lichid: schimbul se face doar când ecranul e plin
    const f = s < 1.04 ? 0 : s < PLIN + .06 ? 1 : 2;
    if (plan.dataset.f !== String(f)) { plan.dataset.f = f; hero.style.visibility = f === 0 ? 'visible' : 'hidden'; fond.style.visibility = f === 1 ? 'visible' : 'hidden'; guri.style.visibility = f === 2 ? 'visible' : 'hidden'; }
    gamaUi.classList.toggle('activ', s > GAMA0 - .14 && s < GAMA1 + .1);

    mouse.fx += (mouse.x - mouse.fx) * Math.min(1, dt * 4); mouse.fy += (mouse.y - mouse.fy) * Math.min(1, dt * 4);
    const par = s < .9 ? 1 - s : 0;
    if (f === 0) {
      textHero.style.transform = `translate3d(0,${(-Math.min(s, 1.1) * H * .95).toFixed(1)}px,0)`;
      fundal.style.transform = `translate3d(${(-mouse.fx * 14).toFixed(2)}px,${(-mouse.fy * 6).toFixed(2)}px,0)`;
      pendul.v += (-pendul.a * 15 - pendul.v * .9 + (calm ? 0 : Math.sin(t / 1900) * 5)) * dt; pendul.a += pendul.v * dt; pendul.a = clamp(pendul.a, -30, 30); eticheta.style.transform = `rotate(${(calm ? -3 : pendul.a).toFixed(3)}deg)`;
    }
    for (const c of corpuri) {
      if (!c.gata) continue; tinteste(c, dt);
      const jos = c.y - c.h * c.k * .5 > H + 12 || c.y + c.h < -900; const vis = !jos && !c.fara; if (vis !== c.vis) { c.vis = vis; c.el.style.visibility = vis ? 'visible' : 'hidden'; }
      const ox = -mouse.fx * par * (14 + c.z * 5), oy = 0;
      if (vis) c.el.style.transform = `translate3d(${(c.x - c.w / 2 + ox).toFixed(2)}px,${(c.y - c.h / 2 + oy).toFixed(2)}px,0) rotate(${c.r.toFixed(2)}deg) scale(${c.k.toFixed(4)})`;
      if (c.um && f === 0) { const lift = clamp((c.hy - c.y) / 60, 0, 1), lat = c.w * c.k0 * (c.fel === 'sticla' ? 1.22 : 1.12); c.um.style.opacity = (1 - lift) * (c.src === 'ananas' ? .7 : 1); c.um.style.transform = `translate3d(${(c.hx - lat / 2 + ox + lat * .035).toFixed(1)}px,${(c.hy + c.h * c.k0 / 2 - lat * (c.fel === 'sticla' ? .125 : .15)).toFixed(1)}px,0)`; }
    }
    for (const p of stropi) if (p.viu) { p.vy += 1900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.y > lichid.at(p.x) && p.vy > 0) { p.viu = false; p.el.style.visibility = 'hidden'; lichid.splash(p.x, 22, .8); } else p.el.style.transform = `translate3d(${p.x}px,${p.y}px,0) scale(${p.m})`; }
    lichid.draw();
    // pe telefoane lente scade rezoluția lichidului, nu cursivitatea
    if (t - ultimReal < 200) { medie += ((t - ultimReal) - medie) * .04; if (++cadre > 70 && medie > 24 && lichid.calitate > .4) { lichid.calitate *= .72; lichid.resize(W, H); lichid.draw(); cadre = 0; medie = 16; } } ultimReal = t;
  }
  let medie = 16, cadre = 0, ultimReal = 0;
  const fundal = $('gradina').querySelector('img'), textHero = hero.querySelector('.hero-text');

  function arata() {
    const a = AROME[activ]; [...nume.children].forEach((p, i) => p.classList.toggle('activ', i === activ));
    fond.style.background = `linear-gradient(${a.c2},${a.c2} 30%,#fff9ee)`; plan.style.setProperty('--p', a.p); plan.style.setProperty('--strop', a.b); laAroma(activ);
  }

  new ResizeObserver(() => { if (plan.clientWidth !== W || plan.clientHeight !== H || devicePixelRatio !== dpr) masoara(); }).observe(plan);
  document.fonts?.ready.then(masoara);
  masoara(); arata(); s = sVechi = sAcum(); activ = clamp(Math.floor((s - GAMA0) / PAS), 0, 5); lichid.colour(AROME[activ], true); arata();
  new IntersectionObserver(([e]) => { const vede = e.isIntersecting && !document.hidden; if (vede && !ruleaza) { ruleaza = true; ultim = performance.now(); requestAnimationFrame(cadru); } else if (!vede) ruleaza = false; }).observe(plan);
  document.addEventListener('visibilitychange', () => { if (document.hidden) ruleaza = false; else if (plan.getBoundingClientRect().bottom > 0 && !ruleaza) { ruleaza = true; ultim = performance.now(); requestAnimationFrame(cadru); } });

  return {
    mergi: i => scrollTo({ top: sectiune.offsetTop + POZITII[AROME[i].id] * H, behavior: calm ? 'auto' : 'smooth' }),
    sari: () => { const c = sticle[activ]; if (!calm) { c.vy = -1050; c.vr += 160; plescait(c.x, -260); } },
    stare: () => ({ s, activ, W, H }),
  };
}
