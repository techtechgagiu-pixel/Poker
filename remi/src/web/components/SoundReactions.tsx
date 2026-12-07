import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { send } from '../net';
import { SOUND_REACTIONS } from '../../shared/sounds';
import { playReaction } from '../sound';
import { useClickOutside } from '../useOutside';

type Fx = { key: number; id: string; name: string };
let fxSeq = 0;
const listeners = new Set<(f: Fx) => void>();
let lastSeen = -1;

/** Called on every room update: play the sound reactions that arrived since the last update. */
export function onRoomChat(chat: { id: number; pid: string; name: string; text: string; ts: number; kind: string }[]) {
  const maxId = chat.length ? chat[chat.length - 1].id : 0;
  if (lastSeen < 0 || maxId < lastSeen) { lastSeen = maxId; return; } // first view of the room: don't replay old sounds
  for (const c of chat) if (c.id > lastSeen && c.kind === 'sound' && Date.now() - c.ts < 15000) {
    playReaction(c.text);
    const f = { key: ++fxSeq, id: c.text, name: c.name };
    listeners.forEach((l) => l(f));
  }
  lastSeen = maxId;
}
export function resetRoomChat() { lastSeen = -1; }

export function SoundButton() {
  const [open, setOpen] = useState(false);
  const room = useStore((s) => s.room);
  if (!room || (room.status !== 'PLAYING' && room.status !== 'FINISHED')) return null;
  return (
    <>
      <button className="tb-btn media-btn" data-toggle="sounds" onClick={() => setOpen((x) => !x)} title="Sunete" aria-label="Sunete" data-nav="btn">🔊</button>
      {open && <SoundMenu onClose={() => setOpen(false)} />}
    </>
  );
}

function SoundMenu({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useClickOutside(ref, onClose, '[data-toggle="sounds"]');
  const used = useStore((s) => s.you?.soundsUsed ?? []);
  const en = useStore((s) => s.settings.lang) === 'en';
  return (
    <div className="sound-menu" ref={ref}>
      <div className="sm-head">{en ? 'Sounds · once each per match' : 'Sunete · fiecare o dată pe meci'}</div>
      <div className="sm-grid">
        {SOUND_REACTIONS.map((s) => {
          const done = used.includes(s.id);
          return (
            <button key={s.id} className={done ? 'used' : ''} aria-disabled={done} onClick={() => { if (done) return; send({ t: 'sound', id: s.id }); onClose(); }}>
              <span className="e">{s.emoji}</span><span className="l">{en ? s.en : s.ro}</span>{done && <span className="u">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Big animated emoji with the sender's name, shown to the whole table. */
export function SoundFloats() {
  const [list, setList] = useState<Fx[]>([]);
  useEffect(() => {
    const l = (f: Fx) => { setList((x) => [...x.slice(-3), f]); setTimeout(() => setList((x) => x.filter((y) => y.key !== f.key)), 2600); };
    listeners.add(l); return () => { listeners.delete(l); };
  }, []);
  return (
    <>
      {list.map((f, i) => {
        const s = SOUND_REACTIONS.find((x) => x.id === f.id);
        return <div key={f.key} className="sound-float" style={{ left: `${38 + (i % 3) * 12}%` }}><span className="e">{s?.emoji ?? '🔊'}</span><span className="n">{f.name}</span></div>;
      })}
    </>
  );
}
