import { useEffect, useState } from 'react';
import { playSmash } from '../sound';

const listeners = new Set<() => void>();
/** Fired when the local player throws away a real joker (not as a closing move). */
export function smashScreen() { playSmash(); listeners.forEach((l) => l()); if (navigator.vibrate) try { navigator.vibrate([40, 30, 220]); } catch { /* ignore */ } }

/** A hammer swings in and cracks the screen: "Ești prost rău :)))". Tap to dismiss. */
export function HammerSmash() {
  const [key, setKey] = useState(0);
  useEffect(() => {
    const l = () => setKey(Date.now());
    listeners.add(l); return () => { listeners.delete(l); };
  }, []);
  useEffect(() => { if (!key) return; const id = setTimeout(() => setKey(0), 4200); return () => clearTimeout(id); }, [key]);
  if (!key) return null;
  // crack lines radiating from the impact point
  const cracks = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2 + ((i * 37) % 10) / 20;
    let x = 50, y = 50; let d = `M50 50`;
    for (let s = 1; s <= 4; s++) { const r = 9 * s + ((i * 13 + s * 7) % 6); const j = (((i + s) * 29) % 9 - 4) / 25; x = 50 + Math.cos(a + j) * r; y = 50 + Math.sin(a + j) * r * 0.62; d += ` L${x.toFixed(1)} ${y.toFixed(1)}`; }
    return d;
  });
  const rings = [7, 14, 23].map((r, k) => Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2 + k * 0.2; return `${(50 + Math.cos(a) * r).toFixed(1)},${(50 + Math.sin(a) * r * 0.62).toFixed(1)}`; }).join(' '));
  return (
    <div className="smash" key={key} onClick={() => setKey(0)}>
      <div className="smash-hammer">🔨</div>
      <svg className="smash-cracks" viewBox="0 0 100 100" preserveAspectRatio="none">
        {cracks.map((d, i) => <path key={i} d={d} />)}
        {rings.map((p, i) => <polygon key={i} points={p} />)}
      </svg>
      <div className="smash-text">Ești prost rău :)))<small>Ai dat jokerul jos!</small></div>
    </div>
  );
}
