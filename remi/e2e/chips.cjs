/** "Adaugă fișe": after losing all points the player gets a button that buys new points and puts them back in. */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let fails = 0;
const ok = (n, p, i = '') => { if (!p) fails++; console.log(`${p ? 'PASS' : 'FAIL'} ${n}${i ? ' — ' + i : ''}`); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 720 } }); const p = await ctx.newPage();
  await p.goto(BASE + '/'); await p.evaluate(() => localStorage.setItem('remi.settings', JSON.stringify({ nickname: 'Ana', skipAnim: true }))); await p.reload();
  const r = await p.evaluate(async () => { const d = await (await fetch('/api/config/defaults')).json();
    return (await fetch('/api/rooms', { method: 'POST', headers: { 'content-type': 'application/json', 'x-guest': 'chips-' + Date.now() }, body: JSON.stringify({ name: 'Ana', mode: 'bots', config: { ...d.config, startingScore: 1, turnSeconds: 5, nextRoundSeconds: 60, rebuy: { enabled: true, amount: 40, max: 2 }, bots: { fillEmpty: true, difficulty: 'hard' } } }) })).json(); });
  await p.evaluate((r) => { localStorage.setItem('remi.room.' + r.code, JSON.stringify({ token: r.token, pid: r.pid })); sessionStorage.setItem('remi.autostart', r.code); }, r);
  await p.goto(`${BASE}/room/${r.code}`);
  const st = () => p.evaluate(() => { const s = window.__remiStore.getState(); return { g: s.game, me: s.game?.me?.seat }; });
  const until = async (fn, ms) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn()) return true; await sleep(400); } return false; };
  await until(async () => !!(await st()).g, 10000);
  await p.locator('.btn-auto').click();
  const btn = p.getByRole('button', { name: /Adaugă fișe/ });
  ok('round/match ends and the "Adaugă fișe" button appears', await until(async () => (await btn.count()) > 0, 240000));
  const before = await st();
  await btn.first().click();
  ok('chips added: my score is 40 and I am active again', await until(async () => { const s = await st(); const me = s.g.seats[s.me]; return me.score >= 40 && me.status === 'ACTIVE' && me.chipsAdded === 1; }, 8000), JSON.stringify((await st()).g.seats.map((x) => [x.score, x.status, x.chipsAdded])));
  ok('game continues (round result, not finished)', (await st()).g.phase === 'ROUND_RESULT');
  void before;
  await b.close(); process.exit(fails ? 1 : 0);
})();
