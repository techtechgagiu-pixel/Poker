import { useState } from 'react';
import { useStore } from '../store';
import { errText } from '../i18n';
import { api, roomTokens, ApiError } from '../api';
import { defaultConfig } from '../../engine/config';
import { GameTabs } from './GameTabs';

export function SepticaHome() {
  const s = useStore((x) => x.settings); const setS = useStore((x) => x.setSettings); const navigate = useStore((x) => x.navigate); const toast = useStore((x) => x.toast);
  const profile = useStore((x) => x.profile);
  const en = s.lang === 'en';
  const L = (ro: string, e: string) => (en ? e : ro);
  const [players, setPlayers] = useState<2 | 3 | 4>(4);
  const [teams, setTeams] = useState(false);
  const [secs, setSecs] = useState(20);
  const [level, setLevel] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const name = s.nickname || profile?.nickname || '';
  const create = async (mode: 'human' | 'bots') => {
    if (!name.trim()) { toast(L('Scrie un nume', 'Enter a nickname'), 'error'); return; }
    setBusy(true);
    try {
      const config = { ...defaultConfig(), turnSeconds: secs };
      config.bots = { fillEmpty: true, difficulty: level };
      const r = await api('/api/rooms', { body: { name, config, mode, kind: 'septica', septica: { players, teams: players === 4 && teams } } });
      roomTokens.set(r.code, { token: r.token, pid: r.pid });
      if (mode === 'bots') sessionStorage.setItem('remi.autostart', r.code);
      navigate('/room/' + r.code);
    } catch (e) { toast(errText(e instanceof ApiError ? e.code : 'error', s.lang), 'error'); } finally { setBusy(false); }
  };
  const join = (e: React.FormEvent) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (/^[A-Z0-9]{6}$/.test(c)) navigate('/join/' + c); else toast(errText('room_not_found', s.lang), 'error'); };
  return (
    <div className="home septica-home">
      <div className="home-bg" />
      <header className="home-head">
        <GameTabs active="septica" />
        <div className="logo">Gagiu's <i>WorkArt</i></div>
        <div className="home-head-right"><button className="chip" onClick={() => navigate('/')}>← {L('Meniu', 'Menu')}</button></div>
      </header>
      <main className="home-main">
        <h1>Septică</h1>
        <p className="sub">{L('Jocul de cărți românesc — 2, 3 sau 4 jucători, cu cameră și voce', 'The Romanian card game — 2, 3 or 4 players, with camera and voice')}</p>
        <div className="name-row">
          <label htmlFor="nick">{L('Poreclă', 'Nickname')}</label>
          <input id="nick" value={name} maxLength={20} onChange={(e) => setS({ nickname: e.target.value })} />
        </div>
        <div className="card sept-create">
          <label>{L('Jucători', 'Players')}
            <select value={players} onChange={(e) => setPlayers(Number(e.target.value) as 2 | 3 | 4)}><option value={2}>2</option><option value={3}>3</option><option value={4}>4</option></select></label>
          {players === 4 && <label className="chk"><input type="checkbox" checked={teams} onChange={(e) => setTeams(e.target.checked)} /> {L('Pe echipe 2 contra 2', '2 vs 2 teams')}</label>}
          <label>{L('Secunde pe mutare', 'Seconds per move')}<input type="number" min={0} max={120} value={secs} onChange={(e) => setSecs(Math.max(0, Math.min(120, Number(e.target.value) || 0)))} /></label>
          <label>{L('Roboți', 'Bots')}
            <select value={level} onChange={(e) => setLevel(e.target.value as any)}><option value="easy">{L('Ușor', 'Easy')}</option><option value="medium">{L('Mediu', 'Medium')}</option><option value="hard">{L('Greu', 'Hard')}</option></select></label>
        </div>
        <div className="main-actions">
          <button className="btn-green big" disabled={busy} onClick={() => create('bots')}>▶ {L('Joacă cu roboți', 'Play vs bots')}</button>
          <button className="btn-gold big" disabled={busy} onClick={() => create('human')}>＋ {L('Creează masă / invitație', 'Create table / invite')}</button>
          <form className="join-form" onSubmit={join}>
            <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} placeholder={L('Cod invitație', 'Invite code')} autoCapitalize="characters" />
            <button className="btn-wood">{L('Intră', 'Join')} →</button>
          </form>
        </div>
        <nav className="menu-grid">
          <button className="menu-tile" onClick={() => navigate('/septica/rules')}><span className="mi">📜</span>{L('Regulile Septicii', 'Septică rules')}</button>
          <button className="menu-tile" onClick={() => navigate('/live')}><span className="mi">📺</span>{L('Mese live', 'Live tables')}</button>
          <button className="menu-tile" onClick={() => navigate('/settings')}><span className="mi">⚙</span>{L('Setări', 'Settings')}</button>
        </nav>
      </main>
    </div>
  );
}

export function SepticaRules() {
  const navigate = useStore((x) => x.navigate); const en = useStore((x) => x.settings.lang) === 'en';
  const L = (ro: string, e: string) => (en ? e : ro);
  return (
    <div className="page">
      <header className="page-head"><button className="btn-wood" onClick={() => navigate('/septica')}>← {L('Înapoi', 'Back')}</button><h1>{L('Regulile Septicii', 'Septică rules')}</h1></header>
      <div className="card rules-text">
        <h3>{L('Pachetul', 'The deck')}</h3>
        <p>{L('32 de cărți: 7, 8, 9, 10, J, Q, K, A în patru culori. Fiecare jucător primește 4 cărți; restul rămâne în talon. Se joacă în 2, 3 sau 4.', '32 cards: 7, 8, 9, 10, J, Q, K, A in four suits. Everyone gets 4 cards; the rest is the stock. 2, 3 or 4 players.')}</p>
        <h3>{L('Cum se joacă', 'How it works')}</h3>
        <ul>
          <li>{L('Primul jucător aruncă o carte. Valoarea ei este valoarea de „tăiat”.', 'The first player plays a card. Its rank is the rank to cut.')}</li>
          <li>{L('Pe rând, fiecare jucător pune câte o carte — oricare. Nu ești obligat să tai, chiar dacă ai cu ce.', 'In turn each player puts down one card — any card. You are never obliged to cut, even if you can.')}</li>
          <li>{L('O carte „taie” dacă are aceeași valoare cu prima carte sau dacă e un 7 (la 3 jucători taie și 8-ul).', 'A card “cuts” if it has the same rank as the first card or is a 7 (with 3 players an 8 cuts too).')}</li>
          <li>{L('Când rândul ajunge din nou la cel care a deschis, el poate tăia el (aceeași valoare sau 7) ca să continue încă o tură, sau poate lua pachetul. Dacă nu are cu ce tăia, ia pachetul.', 'When the turn is back at the player who opened, he may cut (same rank or a 7) to go on for another round, or take the pile. With nothing to cut with he takes it.')}</li>
          <li>{L('Pachetul îl primește cel care a pus ultima carte de tăiere (prima carte a deschizătorului contează). El deschide și mâna următoare. Dacă nimeni nu a tăiat, îl ia deschizătorul.', 'The pile goes to whoever put down the last cutting card (the opener’s first card counts). He opens the next trick. If nobody cut, the opener takes it.')}</li>
          <li>{L('După fiecare mână toți trag din talon, în mod egal, până la 4 cărți. Când talonul s-a golit, se joacă cu cărțile rămase.', 'After each trick everyone draws, equally, back up to 4 cards. When the stock is empty, play on with what is left.')}</li>
        </ul>
        <h3>{L('Punctaj', 'Scoring')}</h3>
        <p>{L('Zecile (10) și așii (A) valorează câte 1 punct — 8 puncte în total. La final câștigă cine are cele mai multe puncte; la egalitate, remiză. La 4 jucători se poate juca pe echipe (locurile 1+3 contra 2+4), punctele partenerilor se adună.', 'Tens and aces are worth 1 point each — 8 in total. At the end the highest score wins; equal scores are a draw. With 4 players you may play in teams (seats 1+3 vs 2+4); partners’ points add up.')}</p>
        <h3>{L('Cameră și voce', 'Camera and voice')}</h3>
        <p>{L('La fel ca la Remi: microfon și cameră pentru toți jucătorii de la masă; spectatorii pot privi și intră la rând pentru un loc.', 'Same as Remi: microphone and camera for every player at the table; spectators can watch and queue for a seat.')}</p>
      </div>
    </div>
  );
}
