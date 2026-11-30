/**
 * Septică — Romanian card game for 2–4 players (32-card deck: 7 8 9 10 J Q K A in four suits).
 * Pure, deterministic state machine (like the Remi engine). The room server is the only writer.
 *
 * Rules (as in the traditional game / reference implementations):
 *  - Everybody gets 4 cards, the rest is the stock. One player leads (the "starter" of the trick) and plays any card;
 *    its rank is the rank to cut.
 *  - Going round the table every other player plays ANY card — nobody is obliged to cut. A card CUTS if it has the same rank
 *    as the starter's first card or is a 7 (with 3 players an 8 cuts too).
 *  - When the turn comes back to the starter (everybody has played once) he either CUTS again (a cutting card from his hand;
 *    the trick goes on for another round) or TAKES the pile. With no cutting card he must take.
 *  - The pile is taken by the player who played the LAST cutting card (the starter's own first card counts), and that player
 *    leads the next trick. Then everybody draws back up to 4 (equally) while the stock lasts.
 *  - Aces and tens are worth 1 point each (8 in total). When all cards are played the highest total wins; equal = draw.
 *    With 4 players the table may be played as two teams (seats 1+3 vs 2+4): partners' points add up.
 */
import { Rng, shuffle } from './tiles';

export const S_RANKS = [7, 8, 9, 10, 11, 12, 13, 14] as const; // 11 = J, 12 = Q, 13 = K, 14 = A
export const S_DECK = 32;
export const HAND_SIZE = 4;
export const cardRank = (id: number) => S_RANKS[id % 8];
export const cardSuit = (id: number) => Math.floor(id / 8); // 0 ♥ 1 ♦ 2 ♣ 3 ♠
export const isPointCard = (id: number) => cardRank(id) === 10 || cardRank(id) === 14;

export class SepticaError extends Error { constructor(public code: string) { super(code); } }

export interface SepticaOpts { players: 2 | 3 | 4; teams: boolean }
export const defaultSepticaOpts = (): SepticaOpts => ({ players: 4, teams: false });

export function sanitizeSepticaOpts(i: unknown): SepticaOpts {
  const o = (i && typeof i === 'object' ? i : {}) as any; const d = defaultSepticaOpts();
  const players = [2, 3, 4].includes(o.players) ? o.players : d.players;
  return { players, teams: players === 4 && o.teams === true };
}

export interface SepticaSeat { seat: number; name: string; isBot: boolean; score: number; status: 'ACTIVE'; stats: { tricks: number; cards: number } }
export interface SepticaEvent { n: number; type: 'play' | 'pass' | 'trick' | 'deal' | 'end'; seat: number | null; card?: number; data?: any }
export interface SepticaResult { points: number[]; cards: number[]; teamPoints: number[] | null; winners: number[]; draw: boolean }

export interface SepticaState {
  kind: 'septica';
  /** Same phase names as Remi so the generic room scheduler (timers, bots, away…) works unchanged. */
  phase: 'WAITING_FOR_DISCARD' | 'MATCH_FINISHED';
  version: number; round: number;
  opts: SepticaOpts; turnSeconds: number;
  seats: SepticaSeat[]; hands: number[][]; stock: number[]; taken: number[][];
  table: { card: number; by: number }[];
  rank: number | null; current: number; leader: number; last: number | null;
  turnDeadline: number | null; pausedRemaining: number | null;
  winner: number | null; draw: boolean; result: SepticaResult | null;
  lastTrick: { taker: number; cards: number[]; points: number; seq: number } | null;
  startedAt: number; finishedAt: number | null;
  events: SepticaEvent[]; eventSeq: number;
  /** compatibility with the shared room code */
  atuDeclaredBy: number[]; nextRoundAt: number | null; outTiles: number[]; pot: number;
}

function ev(g: SepticaState, type: SepticaEvent['type'], seat: number | null, extra: Partial<SepticaEvent> = {}) {
  g.events.push({ n: ++g.eventSeq, type, seat, ...extra });
  if (g.events.length > 40) g.events.splice(0, g.events.length - 40);
}

export function newSeptica(players: { name: string; isBot: boolean }[], opts: SepticaOpts, turnSeconds: number, rng: Rng, now: number): SepticaState {
  if (players.length < 2 || players.length > 4) throw new SepticaError('bad_player_count');
  const deck = shuffle(Array.from({ length: S_DECK }, (_, i) => i), rng);
  const hands = players.map(() => [] as number[]);
  for (let r = 0; r < HAND_SIZE; r++) for (let p = 0; p < players.length; p++) hands[p].push(deck.pop()!);
  const starter = rng(players.length);
  const g: SepticaState = {
    kind: 'septica', phase: 'WAITING_FOR_DISCARD', version: 0, round: 1,
    opts: { ...opts, players: players.length as 2 | 3 | 4, teams: opts.teams && players.length === 4 }, turnSeconds,
    seats: players.map((p, seat) => ({ seat, name: p.name, isBot: p.isBot, score: 0, status: 'ACTIVE', stats: { tricks: 0, cards: 0 } })),
    hands, stock: deck, taken: players.map(() => []), table: [], rank: null, current: starter, leader: starter, last: null,
    turnDeadline: null, pausedRemaining: null, winner: null, draw: false, result: null, lastTrick: null,
    startedAt: now, finishedAt: null, events: [], eventSeq: 0, atuDeclaredBy: [], nextRoundAt: null, outTiles: [], pot: 0,
  };
  ev(g, 'deal', starter);
  settle(g, now);
  g.version++;
  return g;
}

const next = (g: SepticaState, seat: number) => (seat + 1) % g.seats.length;

/** A card cuts if it has the starter's rank or is a 7 (an 8 as well with 3 players). */
export function isCut(g: SepticaState, card: number): boolean {
  const r = cardRank(card);
  return r === 7 || (g.seats.length === 3 && r === 8) || (g.rank !== null && r === g.rank);
}
/** The turn is back at the starter (everybody played once): cut again or take. */
export function atBoundary(g: SepticaState): boolean { return g.table.length > 0 && g.table.length % g.seats.length === 0 && g.current === g.leader; }
export function cutCards(g: SepticaState, seat: number): number[] { return (g.hands[seat] ?? []).filter((c) => isCut(g, c)); }
/** Cards that may be played now. */
export function legalCards(g: SepticaState, seat: number): number[] {
  const h = (g.hands[seat] ?? []).slice();
  return atBoundary(g) ? h.filter((c) => isCut(g, c)) : h;
}
/** Only the starter, at the boundary, may take the pile. */
export function canTakeNow(g: SepticaState, seat: number): boolean { return atBoundary(g) && g.current === seat; }

function setDeadline(g: SepticaState, now: number) { g.turnDeadline = g.turnSeconds > 0 ? now + g.turnSeconds * 1000 : null; }

function assertTurn(g: SepticaState, seat: number) {
  if (g.phase !== 'WAITING_FOR_DISCARD') throw new SepticaError('wrong_phase');
  if (g.pausedRemaining !== null) throw new SepticaError('paused');
  if (g.current !== seat) throw new SepticaError('not_your_turn');
}

export function playCard(g: SepticaState, seat: number, card: number, now: number) {
  assertTurn(g, seat);
  if (!g.hands[seat].includes(card)) throw new SepticaError('not_owner');
  if (!legalCards(g, seat).includes(card)) throw new SepticaError('must_cut_or_take');
  g.hands[seat].splice(g.hands[seat].indexOf(card), 1);
  if (g.table.length === 0) g.rank = cardRank(card);
  g.table.push({ card, by: seat });
  ev(g, 'play', seat, { card });
  g.current = next(g, seat);
  settle(g, now);
  g.version++;
}

/** The starter takes the pile (the player of the last cutting card receives it). */
export function takePile(g: SepticaState, seat: number, now: number) {
  assertTurn(g, seat);
  if (!canTakeNow(g, seat)) throw new SepticaError('cannot_take');
  endTrick(g, now);
  settle(g, now);
  g.version++;
}
export const passTurn = takePile; // wire action name kept: { type: 'pass' }

function endTrick(g: SepticaState, now: number) {
  let taker = g.leader;
  for (let i = g.table.length - 1; i >= 0; i--) if (isCut(g, g.table[i].card)) { taker = g.table[i].by; break; }
  const cards = g.table.map((t) => t.card);
  const points = cards.filter(isPointCard).length;
  g.taken[taker].push(...cards);
  g.seats[taker].stats.tricks++;
  g.lastTrick = { taker, cards, points, seq: (g.lastTrick?.seq ?? 0) + 1 };
  ev(g, 'trick', taker, { data: { cards, points } });
  g.table = []; g.rank = null; g.last = null;
  // everybody draws the same number of cards (up to 4) while the stock lasts, starting with the taker
  const n = g.seats.length; const k = Math.min(HAND_SIZE - g.hands[taker].length, Math.floor(g.stock.length / n));
  for (let r = 0; r < k; r++) for (let j = 0; j < n; j++) g.hands[(taker + j) % n].push(g.stock.pop()!);
  g.leader = taker; g.current = taker;
  refreshScores(g);
  void now;
}

function refreshScores(g: SepticaState) {
  g.seats.forEach((s, i) => { s.score = g.taken[i].filter(isPointCard).length; s.stats.cards = g.taken[i].length; });
}

/** Advance until a decision is really needed: a starter with nothing to cut with takes automatically; end of the game. */
function settle(g: SepticaState, now: number) {
  for (let guard = 0; guard < 16; guard++) {
    if (g.phase === 'MATCH_FINISHED') return;
    if (g.table.length === 0 && g.hands.every((h) => h.length === 0)) return finish(g, now);
    if (atBoundary(g) && cutCards(g, g.current).length === 0) { endTrick(g, now); continue; } // forced take
    if (g.table.length > 0 && g.hands[g.current].length === 0) { endTrick(g, now); continue; } // safety: nobody is stuck
    setDeadline(g, now); return;
  }
}

function finish(g: SepticaState, now: number) {
  // with 3 players a few stock cards may never be dealt: they go to whoever took the last pile
  if (g.stock.length && g.lastTrick) { g.taken[g.lastTrick.taker].push(...g.stock); g.stock = []; }
  refreshScores(g);
  const n = g.seats.length;
  const points = g.seats.map((s) => s.score), cards = g.taken.map((t) => t.length);
  let teamPoints: number[] | null = null; let winners: number[] = [];
  if (g.opts.teams && n === 4) {
    teamPoints = [points[0] + points[2], points[1] + points[3]];
    winners = teamPoints[0] === teamPoints[1] ? [] : teamPoints[0] > teamPoints[1] ? [0, 2] : [1, 3];
  } else {
    const top = Math.max(...points);
    winners = points.map((p, i) => (p === top ? i : -1)).filter((i) => i >= 0);
    if (winners.length === n) winners = [];
  }
  g.draw = winners.length === 0;
  g.winner = winners.length ? winners[0] : null;
  g.result = { points, cards, teamPoints, winners, draw: g.draw };
  g.phase = 'MATCH_FINISHED'; g.turnDeadline = null; g.finishedAt = now;
  ev(g, 'end', g.winner);
}

/** Automatic move when the turn timer expires (always legal, never blocks the table). */
export function autoMove(g: SepticaState, seat: number, now: number) {
  const legal = legalCards(g, seat);
  if (atBoundary(g)) return takePile(g, seat, now);
  const cheap = legal.slice().sort((a, b) => Number(isPointCard(a)) - Number(isPointCard(b)) || Number(isCut(g, a)) - Number(isCut(g, b)) || cardRank(a) - cardRank(b));
  return playCard(g, seat, cheap[0], now);
}

// ------------------------------------------------------------------------------------------------ views & bots
export interface SepticaView {
  kind: 'septica'; phase: SepticaState['phase']; version: number; round: number; opts: SepticaOpts;
  current: number; leader: number; rank: number | null; stock: number;
  table: { card: number; by: number }[];
  /** player who would take the pile now (last cutting card), null while nothing is on the table */
  lastCutter: number | null; boundary: boolean;
  seats: { seat: number; name: string; isBot: boolean; score: number; status: 'ACTIVE'; tiles: number; taken: number; tricks: number }[];
  turnDeadline: number | null; paused: boolean; pausedRemaining: number | null;
  lastTrick: SepticaState['lastTrick']; winner: number | null; draw: boolean; result: SepticaResult | null;
  events: SepticaEvent[]; startedAt: number; finishedAt: number | null;
  /** only the viewer's own cards; opponents' hands and the stock order are never sent */
  me: null | { seat: number; hand: number[]; legal: number[]; /** my cards that cut the pile */ cuts: number[]; canTake: boolean; myTurn: boolean };
}

function lastCutterOf(g: SepticaState): number | null {
  for (let i = g.table.length - 1; i >= 0; i--) if (isCut(g, g.table[i].card)) return g.table[i].by;
  return g.table.length ? g.leader : null;
}

export function septicaView(g: SepticaState, seat: number | null): SepticaView {
  const mine = seat !== null && g.seats[seat] ? seat : null;
  const myTurn = mine !== null && g.current === mine && g.phase === 'WAITING_FOR_DISCARD';
  return {
    kind: 'septica', phase: g.phase, version: g.version, round: g.round, opts: g.opts, current: g.current, leader: g.leader, rank: g.rank, stock: g.stock.length,
    table: g.table.slice(), lastCutter: lastCutterOf(g), boundary: atBoundary(g),
    seats: g.seats.map((s, i) => ({ seat: s.seat, name: s.name, isBot: s.isBot, score: s.score, status: 'ACTIVE', tiles: g.hands[i].length, taken: g.taken[i].length, tricks: s.stats.tricks })),
    turnDeadline: g.turnDeadline, paused: g.pausedRemaining !== null, pausedRemaining: g.pausedRemaining,
    lastTrick: g.lastTrick, winner: g.winner, draw: g.draw, result: g.result, events: g.events.slice(-10), startedAt: g.startedAt, finishedAt: g.finishedAt,
    me: mine === null ? null : { seat: mine, hand: g.hands[mine].slice().sort((a, b) => cardSuit(a) - cardSuit(b) || cardRank(a) - cardRank(b)),
      legal: myTurn ? legalCards(g, mine) : [], cuts: g.table.length ? cutCards(g, mine) : [], canTake: myTurn && canTakeNow(g, mine), myTurn },
  };
}

export type SepticaMove = { type: 'play'; card: number } | { type: 'pass' };
export type SLevel = 'easy' | 'medium' | 'hard';

/** Bots see exactly what a human sees (own hand + public information). */
export function septicaBot(v: SepticaView, level: SLevel, rng: Rng): SepticaMove {
  const me = v.me!; const hand = me.hand; const rankOf = cardRank;
  const pile = v.table.map((t) => t.card); const pts = pile.filter(isPointCard).length;
  const cheapest = (cs: number[]) => cs.slice().sort((a, b) => Number(isPointCard(a)) - Number(isPointCard(b)) || rankOf(a) - rankOf(b))[0];
  if (v.table.length === 0) {
    // leading: easy = random; otherwise a cheap card that is not a 7 or a point card
    if (level === 'easy') return { type: 'play', card: hand[rng(hand.length)] };
    const pool = hand.filter((c) => !isPointCard(c) && rankOf(c) !== 7);
    return { type: 'play', card: cheapest(pool.length ? pool : hand) };
  }
  if (v.boundary) {
    // I am the starter: cut again, or take the pile
    if (!me.cuts.length) return { type: 'pass' };
    if (level === 'easy') return rng(100) < 50 ? { type: 'play', card: me.cuts[rng(me.cuts.length)] } : { type: 'pass' };
    if (v.lastCutter === me.seat) return { type: 'pass' }; // the pile is mine already
    const worth = pts >= 1 || (level === 'hard' && pile.length >= 2 * v.seats.length);
    if (!worth) return { type: 'pass' };
    return { type: 'play', card: me.cuts.find((c) => rankOf(c) !== 7) ?? me.cuts[0] }; // keep 7s when a same-rank card will do
  }
  // mid-round: any card is allowed; cut when the pile is worth it, otherwise throw something cheap
  if (level === 'easy') return { type: 'play', card: hand[rng(hand.length)] };
  const noCut = hand.filter((c) => !me.cuts.includes(c));
  if (me.cuts.length && (pts >= 1 || level === 'hard' && pile.length >= v.seats.length)) return { type: 'play', card: me.cuts.find((c) => rankOf(c) !== 7) ?? me.cuts[0] };
  const spare = noCut.filter((c) => !isPointCard(c));
  return { type: 'play', card: cheapest(spare.length ? spare : noCut.length ? noCut : hand) };
}
