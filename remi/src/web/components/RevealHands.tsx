import { useStore } from '../store';
import { Tile } from './Tile';
import { tileFace } from '../../engine/tiles';
import type { GameView } from '../../engine/view';

/** After a round every player's tiles are turned face-up for the whole table. */
export function RevealHands({ v }: { v: GameView }) {
  const en = useStore((s) => s.settings.lang) === 'en';
  const hands = v.result?.hands;
  if (!hands) return null;
  const sortedOf = (h: number[]) => h.slice().sort((a, b) => { const fa = tileFace(a), fb = tileFace(b); return (fa.falseJoker ? 99 : fa.color) - (fb.falseJoker ? 99 : fb.color) || fa.num - fb.num; });
  const rows = v.seats.map((s) => ({ s, h: hands[s.seat] ?? [], lay: v.result!.layouts?.[s.seat] ?? null, nr: v.result!.layoutRows?.[s.seat] ?? 2 })).filter((r) => r.h.length);
  if (!rows.length) return null;
  return (
    <div className="reveal-hands">
      <h4>{en ? 'Everyone’s tiles' : 'Piesele tuturor'}</h4>
      {rows.map(({ s, h, lay, nr }) => {
        const nrows = nr === 3 ? 3 : 2; const cols = lay ? Math.ceil(lay.length / nrows) : 0;
        const grid = lay ? Array.from({ length: nrows }, (_, r) => lay.slice(r * cols, (r + 1) * cols)).filter((row) => row.some((x) => x !== null)) : [sortedOf(h)];
        return (
        <div key={s.seat} className={`reveal-row ${s.seat === v.result!.winner ? 'winner' : ''}`}>
          <b>{s.name}{s.seat === v.result!.winner ? ' 🏆' : ''}</b>
          <div className="reveal-tiles">{grid.map((row, ri) => (
            <div key={ri} className="reveal-line">{row.map((id, ci) => id === null ? <span key={ci} className="reveal-gap" /> : <Tile key={id} id={id} joker={v.joker} w={30} h={42} />)}</div>
          ))}</div>
        </div>
        );
      })}
    </div>
  );
}
