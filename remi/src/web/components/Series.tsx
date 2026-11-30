import { useStore } from '../store';

/** "Clasamentul serii": matches won by each player in this room (survives rematches). */
export function Series() {
  const series = useStore((s) => s.room?.series) ?? [];
  const en = useStore((s) => s.settings.lang) === 'en';
  if (!series.length) return null;
  const rows = series.slice().sort((a, b) => b.wins - a.wins || a.played - b.played);
  return (
    <div className="series-box">
      <h4>🏅 {en ? 'Session standings' : 'Clasamentul serii'}</h4>
      <table className="score-table"><tbody>{rows.map((e, i) => <tr key={e.pid}><td>{i + 1}</td><td>{e.name}</td><td><b>{e.wins}</b> / {e.played}</td></tr>)}</tbody></table>
    </div>
  );
}
