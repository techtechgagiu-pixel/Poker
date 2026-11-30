import { describe, it, expect } from 'vitest';
import { newSeptica, playCard, takePile, legalCards, cutCards, atBoundary, canTakeNow, cardRank, isPointCard, autoMove, septicaView, septicaBot, SepticaState } from '../src/engine/septica';
import { secureRng } from '../src/engine/tiles';

const mk = (n: 2 | 3 | 4, teams = false) =>
  newSeptica(Array.from({ length: n }, (_, i) => ({ name: 'P' + i, isBot: false })), { players: n, teams }, 30, secureRng, 0);
// card ids: id % 8 -> rank [7,8,9,10,J,Q,K,A], id / 8 -> suit
const R7 = 0, R8 = 1, R9 = 2, R10 = 3, RJ = 4, RQ = 5, RK = 6, RA = 7;
const c = (rank: number, suit = 0) => suit * 8 + rank;

function setup(n: 2 | 3 | 4, hands: number[][]): SepticaState {
  const g = mk(n);
  g.leader = g.current = 0;
  hands.forEach((h, i) => (g.hands[i] = h));
  return g;
}

describe('Septică engine', () => {
  it('deals 4 cards each from a 32-card deck, no duplicates', () => {
    for (const n of [2, 3, 4] as const) {
      const g = mk(n);
      expect(g.hands.every((h) => h.length === 4)).toBe(true);
      const all = [...g.hands.flat(), ...g.stock];
      expect(new Set(all).size).toBe(32);
    }
  });

  it('other players may put ANY card, even holding a cutting card', () => {
    const g = setup(3, [[c(R9), c(RJ), c(RQ), c(RK)], [c(R9, 1), c(R7), c(R8), c(RA)], [c(R10), c(RJ, 1), c(RQ, 1), c(RK, 1)]]);
    playCard(g, 0, c(R9), 0);
    expect(legalCards(g, 1).length).toBe(4); // may play anything
    expect(cutCards(g, 1).sort()).toEqual([c(R7), c(R8), c(R9, 1)].sort()); // 9, 7 and (3 players) 8 cut
  });

  it('a 7 cuts; with 3 players an 8 cuts too, not with 2 or 4', () => {
    const g3 = setup(3, [[c(R9)], [c(R8)], [c(R10)]]); g3.stock = []; g3.rank = 9; g3.table = [{ card: c(R9), by: 0 }];
    expect(cutCards(g3, 1)).toEqual([c(R8)]);
    const g2 = setup(2, [[c(R9)], [c(R8)]]); g2.rank = 9; g2.table = [{ card: c(R9), by: 0 }];
    expect(cutCards(g2, 1)).toEqual([]);
  });

  it('forced take gives the pile to the last cutter and he opens the next trick', () => {
    const g = setup(3, [[c(R9), c(RJ), c(RQ), c(RK)], [c(R7), c(RA), c(RQ, 1), c(RK, 1)], [c(R10), c(RJ, 1), c(RK, 2), c(RQ, 2)]]);
    g.stock = [];
    playCard(g, 0, c(R9), 0); playCard(g, 1, c(R7), 0); playCard(g, 2, c(R10), 0);
    expect(g.table.length).toBe(0);
    expect(g.taken[1].length).toBe(3); // player 1 played the last cutting card
    expect(g.current).toBe(1); expect(g.leader).toBe(1);
    expect(g.seats[1].score).toBe(1); // the 10 on the table
  });

  it('starter may cut again (trick goes on) or take', () => {
    const g = setup(2, [[c(R9), c(R9, 1), c(RJ), c(RQ)], [c(RK), c(RA), c(RK, 1), c(RQ, 1)]]);
    playCard(g, 0, c(R9), 0); playCard(g, 1, c(RK), 0);
    expect(atBoundary(g)).toBe(true);
    expect(legalCards(g, 0)).toEqual([c(R9, 1)]); // only cutting cards
    expect(canTakeNow(g, 0)).toBe(true);
    playCard(g, 0, c(R9, 1), 0);
    expect(g.table.length).toBe(3); expect(g.current).toBe(1);
    playCard(g, 1, c(RA), 0); // the second round ends back at 0 with no cutting card -> forced take; 0 played the last cut
    expect(g.table.length).toBe(0); expect(g.taken[0].length).toBe(4); expect(g.current).toBe(0);
    expect(g.seats[0].score).toBe(1); // the ace
  });

  it('nobody cut: the starter takes his own pile', () => {
    const g = setup(2, [[c(R9), c(RJ), c(RQ), c(RK)], [c(R10), c(RA), c(RK, 1), c(RQ, 1)]]);
    g.stock = [];
    playCard(g, 0, c(R9), 0); playCard(g, 1, c(R10), 0);
    expect(g.taken[0].length).toBe(2); expect(g.current).toBe(0);
  });

  it('only the starter at the boundary can take', () => {
    const g = setup(2, [[c(R9), c(R9, 1), c(RJ), c(RQ)], [c(RK), c(RA), c(RK, 1), c(RQ, 1)]]);
    playCard(g, 0, c(R9), 0);
    expect(canTakeNow(g, 1)).toBe(false);
    expect(() => takePile(g, 1, 0)).toThrow();
    playCard(g, 1, c(RK), 0);
    expect(() => playCard(g, 0, c(RJ), 0)).toThrow(); // must cut or take
    takePile(g, 0, 0);
    expect(g.taken[0].length).toBe(2);
  });

  it('refills everybody equally and ends consistently (bots, 2/3/4 players)', () => {
    for (const n of [2, 3, 4] as const) for (let t = 0; t < 40; t++) {
      const g = mk(n);
      let guard = 0;
      while (g.phase !== 'MATCH_FINISHED' && guard++ < 3000) {
        const mv = septicaBot(septicaView(g, g.current), (['easy', 'medium', 'hard'] as const)[t % 3], secureRng);
        if (mv.type === 'play') playCard(g, g.current, mv.card, 0); else takePile(g, g.current, 0);
        const sizes = new Set(g.hands.map((h) => h.length)); expect(sizes.size).toBeLessThanOrEqual(2);
      }
      expect(g.phase).toBe('MATCH_FINISHED');
      expect(g.taken.reduce((a, t2) => a + t2.length, 0)).toBe(32);
      expect(g.result!.points.reduce((a, b) => a + b, 0)).toBe(8);
    }
  });

  it('autoMove never throws and always advances', () => {
    for (const n of [2, 3, 4] as const) {
      const g = mk(n); let guard = 0;
      while (g.phase !== 'MATCH_FINISHED' && guard++ < 3000) autoMove(g, g.current, 0);
      expect(g.phase).toBe('MATCH_FINISHED');
    }
  });

  it('views never leak other hands or the stock', () => {
    const g = mk(3);
    const v = septicaView(g, 1);
    expect(JSON.stringify(v)).not.toContain(JSON.stringify(g.stock));
    expect(v.me!.hand.slice().sort()).toEqual(g.hands[1].slice().sort());
    expect(septicaView(g, null).me).toBeNull();
    expect((v as any).hands).toBeUndefined();
  });

  it('team scoring 2v2 sums partners; point cards are tens and aces', () => {
    const g = mk(4, true); let guard = 0;
    while (g.phase !== 'MATCH_FINISHED' && guard++ < 3000) autoMove(g, g.current, 0);
    expect(g.result!.teamPoints!.reduce((a, b) => a + b, 0)).toBe(8);
    expect([...Array(32).keys()].filter(isPointCard).length).toBe(8);
    expect(cardRank(0)).toBe(7);
  });
});
