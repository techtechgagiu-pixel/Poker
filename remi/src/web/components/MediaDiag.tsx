import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useMedia, useStore } from '../store';
import { useClickOutside } from '../useOutside';

type Row = { pid: string; name: string; state: string; path: string; audio: string; video: string };

/** "De ce nu mă aude / nu mă vede?" — per player: connection state, route (direct / TURN relay), live audio & video tracks. */
export function MediaDiag({ onClose }: { onClose: () => void }) {
  const en = useStore((s) => s.settings.lang) === 'en';
  const L = (ro: string, e: string) => (en ? e : ro);
  const room = useStore((s) => s.room)!; const you = useStore((s) => s.you)!;
  const { micOn, camOn } = useMedia();
  const [rows, setRows] = useState<Row[]>([]);
  const [perm, setPerm] = useState<{ mic: string; cam: string }>({ mic: '?', cam: '?' });
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, onClose, '[data-toggle="mediadiag"]');
  useEffect(() => {
    let alive = true;
    const q = async (name: string) => { try { return (await navigator.permissions.query({ name: name as PermissionName })).state; } catch { return '?'; } };
    const tick = async () => {
      const peers = useMedia.getState().peers;
      const pcs: Map<string, { pc: RTCPeerConnection }> | undefined = (window as any).__remiPcs;
      const out: Row[] = [];
      for (const m of room.members) {
        if (m.pid === you.pid || m.role !== 'player') continue;
        const p = peers[m.pid]; const e = pcs?.get(m.pid);
        let path = '-';
        if (e?.pc) {
          try {
            const stats = await e.pc.getStats(); let pairId: string | undefined;
            stats.forEach((r) => { if (r.type === 'transport' && (r as any).selectedCandidatePairId) pairId = (r as any).selectedCandidatePairId; });
            stats.forEach((r) => { if (r.type === 'candidate-pair' && (pairId ? r.id === pairId : (r as any).nominated && (r as any).state === 'succeeded')) {
              const lc: any = stats.get((r as any).localCandidateId), rc: any = stats.get((r as any).remoteCandidateId);
              const t = [lc?.candidateType, rc?.candidateType].includes('relay') ? 'relay (TURN)' : lc?.candidateType === 'host' && rc?.candidateType === 'host' ? 'direct (LAN)' : 'direct';
              path = t;
            } });
          } catch { /* ignore */ }
        }
        const tr = (k: 'audio' | 'video') => { const t = p?.stream?.getTracks().filter((x) => x.kind === k) ?? []; return !t.length ? (en ? 'none' : 'nimic') : t.some((x) => x.readyState === 'live' && !x.muted) ? 'OK' : (en ? 'silent' : 'fără semnal'); };
        out.push({ pid: m.pid, name: m.name, state: p?.state ?? (e ? e.pc.connectionState : '—'), path, audio: tr('audio'), video: tr('video') });
      }
      if (!alive) return;
      setRows(out); setPerm({ mic: await q('microphone'), cam: await q('camera') });
    };
    tick(); const i = setInterval(tick, 1500);
    return () => { alive = false; clearInterval(i); };
  }, [room.members.length]);
  const tips: string[] = [];
  if (perm.mic === 'denied' || perm.cam === 'denied') tips.push(L('Browserul a blocat microfonul/camera: permite-le din setările site-ului și reîncarcă pagina.', 'The browser blocked the microphone/camera: allow it in site settings and reload.'));
  if (!micOn && !camOn) tips.push(L('Nici microfonul, nici camera nu sunt pornite la tine.', 'Neither your microphone nor camera is on.'));
  if (rows.some((r) => r.state === 'failed')) tips.push(L('O conexiune a eșuat — închide și redeschide camera/microfonul; dacă persistă, schimbă rețeaua (Wi‑Fi ↔ date mobile).', 'A connection failed — toggle the camera/mic; if it persists switch network (Wi‑Fi ↔ mobile data).'));
  if (rows.some((r) => r.state === 'connected' && r.audio !== 'OK' && r.video !== 'OK')) tips.push(L('Conectat, dar celălalt nu trimite încă sunet/imagine (nu a pornit microfonul/camera).', 'Connected, but the other player is not sending audio/video yet.'));
  return createPortal(
    <div className="media-diag" ref={ref} role="dialog">
      <div className="cp-head">🩺 {L('Diagnostic voce / cameră', 'Voice / camera diagnostics')} <button onClick={onClose} aria-label="close">✕</button></div>
      <p className="small">{L('Eu', 'Me')}: 🎤 {micOn ? 'on' : 'off'} ({perm.mic}) · 📷 {camOn ? 'on' : 'off'} ({perm.cam})</p>
      <table className="score-table"><thead><tr><th /><th>{L('Stare', 'State')}</th><th>{L('Traseu', 'Route')}</th><th>🔊</th><th>🎥</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.pid}><td>{r.name}</td><td>{r.state}</td><td>{r.path}</td><td>{r.audio}</td><td>{r.video}</td></tr>)}</tbody></table>
      {rows.length === 0 && <p className="muted">{L('Niciun alt jucător conectat.', 'No other connected player.')}</p>}
      {tips.map((x, i) => <p key={i} className="tip">💡 {x}</p>)}
    </div>,
    document.body,
  );
}
