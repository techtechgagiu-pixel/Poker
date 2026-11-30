# Septică — rules as implemented

Separate game next to Remi (tab "Remi | Septică" in the top corner). Same rooms, invitation codes/links, spectators + queue,
chat, voice and video. Server-authoritative: a client only ever receives its own cards (`septicaView`).

Rules follow the traditional game (checked against an open-source reference implementation; sources: github.com/claudiu-persoiu/septica).

* Deck: 32 cards (7 8 9 10 J Q K A × 4 suits). 2, 3 or 4 players (4 players may play 2 v 2 teams, seats 1+3 vs 2+4).
* Each player gets 4 cards; the rest is the stock. A random player opens the first trick.
* The opener plays any card; its rank is the rank to **cut**.
* Going round the table, every other player puts down **one card — any card**. Nobody is obliged to cut, even holding a cutting card.
* A card **cuts** if it has the same rank as the opener's first card or is a **7** (with **3 players an 8 also cuts**).
* When the turn is back at the opener (everybody played once) he must either **cut again** (a cutting card from his hand — the trick goes on for another round)
  or **take the pile**. With nothing to cut with he takes it automatically.
* The pile goes to the player who put down the **last cutting card** (the opener's own first card counts; if nobody else cut, the opener takes it).
  The taker opens the next trick.
* After each trick everybody draws the same number of cards, back up to 4, while the stock lasts (taker first). With 3 players a leftover of
  1–2 undealt cards goes to whoever took the last pile.
* Aces and tens are worth **1 point each** (8 in total). When all cards are played the highest total wins; equal points are a draw.
  Teams add partners' points.
* Turn timer (default 20 s, 0 = unlimited): on timeout the server plays a legal cheap card (or takes the pile at the boundary).
* Leaving the table / app in the background / AUTO: a robot (easy/medium/hard) plays at once.
* Not applicable to Septică: draw vote, Atu, corner pot, chips. Pause and save votes work.

Implementation: `src/engine/septica.ts` (pure state machine + bot), room hooks in `src/worker/room.ts` (`kind: 'septica'`),
UI in `src/web/septica/`. Tests: `test/septica.test.ts`, `e2e/septica.cjs`.
