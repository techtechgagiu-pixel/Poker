import { AROME } from './date.js';
import { porneste } from './scena.js';
const $ = id => document.getElementById(id);
const fara = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const sticle = n => n === 1 ? 'o sticlă' : `${n} ${n % 100 >= 20 || (n && n % 100 === 0) ? 'de ' : ''}sticle`;

// ---------- lada (rămâne în browserul vizitatorului) ----------
const CHEIE = 'fructe_lada';
let lada = {}; try { lada = JSON.parse(localStorage.getItem(CHEIE)) || {}; } catch { /* fără stocare */ }
const total = () => AROME.reduce((n, a) => n + (lada[a.id] || 0), 0);
function pune(id, cat) {
  lada[id] = Math.max(0, Math.min(999, (lada[id] || 0) + cat)); if (!lada[id]) delete lada[id];
  try { localStorage.setItem(CHEIE, JSON.stringify(lada)); } catch { /* fără stocare */ }
  deseneaza(cat > 0 ? id : null);
}
$('arome').innerHTML = AROME.map(a => `<div class="aroma" data-id="${a.id}"><img src="/img/grup-${a.id}.webp" alt="" loading="lazy"><span id="et-${a.id}">${a.nume.join(' ')}</span><div class="pas" role="group" aria-labelledby="et-${a.id}"><button type="button" data-c="-1" aria-label="Scoate o sticlă">−</button><output>0</output><button type="button" data-c="1" aria-label="Adaugă o sticlă">+</button></div></div>`).join('');
$('arome').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) pune(b.closest('.aroma').dataset.id, +b.dataset.c); });
function deseneaza(nou) {
  const n = total(), nr = $('nr'); nr.hidden = !n; nr.textContent = n; if (nou) { nr.classList.remove('salt'); void nr.offsetWidth; nr.classList.add('salt'); }
  for (const r of $('arome').children) { const c = lada[r.dataset.id] || 0; r.querySelector('output').textContent = c; r.querySelector('[data-c="-1"]').disabled = !c; }
  $('lada-stare').textContent = n ? `Ai ${sticle(n)} în ladă.` : 'Lada e goală. Alege câteva sticle.';
  const toate = AROME.flatMap(a => Array(Math.min(12, lada[a.id] || 0)).fill(a.id)), MAX = 10, vad = n > MAX ? amesteca(MAX) : toate;
  const fata = Math.min(5, vad.length), cutie = $('lada-sticle');
  cutie.innerHTML = vad.map((id, k) => { const sp = k >= fata, col = sp ? k - fata : k, st = .5 + col * 17.3 + (sp ? 3.5 : 0); return `<img src="/img/sticla-${id}-s.webp" alt="" style="left:${st}%;z-index:${sp ? 1 : 2};${sp ? 'bottom:7%;' : ''}" class="${sp ? 'sp ' : ''}${nou && k === vad.lastIndexOf(nou) ? '' : 'st2'}">`; }).join('') + (n > MAX ? `<span class="plus-rest">+${n - MAX}</span>` : '');
}
// când sunt mai multe sticle decât încap în desen, arată un amestec proporțional
function amesteca(max) {
  const n = total(), ids = AROME.filter(a => lada[a.id]).map(a => ({ id: a.id, k: Math.max(1, Math.round(lada[a.id] / n * max)) })); const out = ids.flatMap(o => Array(o.k).fill(o.id));
  const mare = ids.reduce((a, b) => lada[a.id] >= lada[b.id] ? a : b).id; while (out.length < max) out.splice(out.indexOf(mare), 0, mare); while (out.length > max) out.splice(out.indexOf(mare), 1); return out;
}

// ---------- scena ----------
$('raft').innerHTML = AROME.map((a, i) => `<button type="button" data-i="${i}" aria-pressed="false" style="--c:${a.c2}"><img src="/img/grup-${a.id}.webp" alt=""><span>${a.nume.join(' ')}</span></button>`).join('');
let arom = 0;
const scena = porneste({ laAroma: i => {
  arom = i; const a = AROME[i]; $('f-nume').textContent = a.nume.join(' '); $('f-desc').textContent = a.desc;
  [...$('raft').children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
} });
$('raft').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) scena.mergi(+b.dataset.i); });
$('f-pune').addEventListener('click', () => { pune(AROME[arom].id, 1); scena.sari(); const b = $('f-pune'); b.textContent = `În ladă: ${lada[AROME[arom].id]}`; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Pune în ladă'; }, 1500); });

// ---------- antet ----------
const antet = $('antet'), legaturi = [...document.querySelectorAll('[data-nav]')];
const repere = () => { const y = scrollY + innerHeight * .4, H = $('plan').clientHeight, top = $('acasa').offsetTop; const lista = [['acasa', 0], ['gama', top + 1.2 * H], ['beneficii', top + 6 * H], ['despre', $('despre').offsetTop], ['distributie', $('distributie').offsetTop], ['comanda', $('comanda').offsetTop]]; return lista.findLast(([, p]) => y >= p)?.[0] || 'acasa'; };
let cerut = false;
const laScroll = () => { if (cerut) return; cerut = true; requestAnimationFrame(() => { cerut = false; antet.classList.toggle('jos', scrollY > innerHeight * .12); const r = repere(); legaturi.forEach(a => { const da = a.dataset.nav === r; a.classList.toggle('aici', da); da ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }); }); };
addEventListener('scroll', laScroll, { passive: true }); addEventListener('resize', laScroll); laScroll();
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a) return;
  if (a.dataset.seg) $('formular').elements.pentru.value = a.dataset.seg;
  a.closest('dialog')?.close(); if (a.closest('.foaie')) a.blur();
});

// ---------- meniu și căutare ----------
$('deschide-meniu').addEventListener('click', () => $('meniu').showModal());
const SUBIECTE = [
  ...AROME.map(a => ({ t: a.nume.join(' '), d: a.desc, h: '#' + a.id, img: `/img/grup-${a.id}.webp`, k: a.cauta })),
  { t: 'Despre noi', d: 'De la borcanul din cămară', h: '#despre', ic: 'i-frunza', k: 'cine suntem poveste compot' },
  { t: 'Beneficii', d: '100% natural, fără aditivi artificiali', h: '#beneficii', ic: 'i-inima', k: 'natural aditivi gust sanatos racoritor' },
  { t: 'Distribuție', d: 'Hoteluri, săli de fitness, cafenele, magazine', h: '#distributie', ic: 'i-hotel', k: 'hotel restaurant fitness sala cafenea magazin horeca' },
  { t: 'Contact și comandă', d: 'Umple lada și trimite cererea', h: '#comanda', ic: 'i-cos', k: 'comanda cumpara pret livrare telefon email lada' },
];
const cauta = $('cauta'), camp = $('cauta-in');
function rezultate() {
  const q = fara(camp.value.trim()), gasit = q ? SUBIECTE.filter(o => q.split(/\s+/).every(w => fara(`${o.t} ${o.d} ${o.k}`).includes(w))) : SUBIECTE.slice(0, 6);
  $('cauta-rez').innerHTML = gasit.map(o => `<a href="${o.h}">${o.img ? `<img src="${o.img}" alt="">` : `<svg><use href="#${o.ic}"/></svg>`}<span><b>${o.t}</b>${o.d}</span></a>`).join('') || '<p>Nu avem așa ceva. Încearcă un fruct: piersică, mango, kiwi.</p>';
}
$('deschide-cauta').addEventListener('click', () => { camp.value = ''; rezultate(); cauta.showModal(); camp.focus(); });
camp.addEventListener('input', rezultate);
camp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('cauta-rez').querySelector('a')?.click(); } });
for (const d of [cauta, $('meniu')]) d.addEventListener('click', e => { if (e.target === d) d.close(); });

// ---------- cererea ----------
const form = $('formular'), eroare = $('eroare');
const spune = (t, camp) => { eroare.textContent = t; eroare.hidden = !t; camp?.focus(); };
form.addEventListener('submit', async e => {
  e.preventDefault(); const f = form.elements;
  if (!total()) return spune('Lada e goală. Adaugă cel puțin o sticlă.');
  if (!f.nume.value.trim()) return spune('Scrie-ne numele tău.', f.nume);
  const c = f.contact.value.trim(); if (!/^\S+@\S+\.\S{2,}$/.test(c) && c.replace(/\D/g, '').length < 9) return spune('Scrie un număr de telefon sau o adresă de e-mail validă.', f.contact);
  if (!f.acord.checked) return spune('Bifează acordul, ca să te putem contacta.', f.acord);
  spune(''); const b = form.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Se trimite…';
  try {
    const r = await fetch('/api/comanda', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nume: f.nume.value.trim(), contact: c, pentru: f.pentru.value, mesaj: f.mesaj.value.trim(), site: f.site.value, acord: true, lada }) });
    if (!r.ok) throw new Error((await r.json().catch(() => ({}))).eroare || '');
    $('gata-text').textContent = `${sticle(total()).replace(/^o/, 'O')}, pe numele ${f.nume.value.trim()}. Te contactăm la ${c} cu prețul și livrarea.`;
    form.hidden = true; $('gata').hidden = false; $('gata').focus(); form.reset(); lada = {}; try { localStorage.removeItem(CHEIE); } catch { /* fără stocare */ } deseneaza();
  } catch (err) { spune(err.message || 'Cererea n-a plecat. Verifică internetul și apasă din nou.'); }
  b.disabled = false; b.textContent = 'Trimite cererea';
});
$('din-nou').addEventListener('click', () => { $('gata').hidden = true; form.hidden = false; form.scrollIntoView({ block: 'center' }); });
deseneaza();
