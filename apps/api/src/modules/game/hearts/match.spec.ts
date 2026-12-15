import type { Card, Rank, Suit } from '../cards/deck.js';
import {
  createMatch,
  passCards,
  playCard,
  settlePoints,
  type Match,
  type Seat,
} from './match.js';

const keepOrder = (cards: readonly Card[]) => [...cards];

function seats(): Seat[] {
  return [0, 1, 2, 3].map((seat) => ({
    id: `p${seat}`,
    nickname: `Player ${seat}`,
    seat,
  }));
}

function card(suit: Suit, rank: Rank): Card {
  return { id: `${suit}-${rank}`, suit, rank };
}

function must<T extends { ok: true; match: Match } | { ok: false }>(
  result: T,
): Match {
  if (!result.ok) {
    throw new Error('expected a legal move');
  }

  return result.match;
}

describe('hearts', () => {
  it('deals 13 cards and asks for a pass to the left', () => {
    const match = createMatch({ players: seats(), shuffle: keepOrder });

    expect(match.phase.kind).toBe('pass');
    expect(match.passDirection).toBe('left');
    expect(match.players.map((player) => player.hand.length)).toEqual([
      13, 13, 13, 13,
    ]);
  });

  it('passes three cards, then the two of clubs leads', () => {
    let match = createMatch({ players: seats(), shuffle: keepOrder });
    const sent = new Map<string, string>();

    for (let step = 0; step < 4; step += 1) {
      const phase = match.phase;

      if (phase.kind !== 'pass') {
        break;
      }

      const player = match.players.find((seat) => !(seat.id in phase.sent));

      if (!player || match.phase.kind !== 'pass') {
        break;
      }

      const cards = player.hand.slice(0, 3);
      sent.set(player.id, cards[0]?.id ?? '');
      match = must(passCards(match, player.id, cards.map((item) => item.id)));
    }

    expect(match.phase.kind).toBe('play');
    expect(match.currentPlayerId).toBe(
      match.players.find((player) =>
        player.hand.some((item) => item.id === 'clubs-2'),
      )?.id,
    );
    expect(
      match.players.find((player) => player.id === 'p1')?.hand.some((item) => item.id === sent.get('p0')),
    ).toBe(true);
  });

  it('rejects an off-suit play and a heart lead before hearts are broken', () => {
    const leader = createMatch({
      players: seats(),
      hands: [
        [card('clubs', '2'), card('hearts', 'A'), card('diamonds', '4')],
        [card('clubs', 'K'), card('hearts', '2'), card('diamonds', '9')],
        [card('diamonds', 'A'), card('clubs', '3')],
        [card('spades', 'Q'), card('diamonds', '5')],
      ],
    });

    expect(playCard(leader, 'p0', 'hearts-A')).toEqual({
      ok: false,
      reason: 'lead-deuce',
    });

    let match = must(playCard(leader, 'p0', 'clubs-2'));

    expect(playCard(match, 'p1', 'hearts-2')).toEqual({
      ok: false,
      reason: 'follow-suit',
    });

    match = must(playCard(match, 'p1', 'clubs-K'));
    match = must(playCard(match, 'p2', 'clubs-3'));
    match = must(playCard(match, 'p3', 'diamonds-5'));

    expect(match.currentPlayerId).toBe('p1');
    expect(playCard(match, 'p1', 'hearts-2')).toEqual({
      ok: false,
      reason: 'hearts-lead',
    });
  });

  it('gives the moon to everyone else and names the lowest score', () => {
    const points = settlePoints([
      { playerId: 'p0', cards: [card('spades', 'Q'), card('hearts', 'A')] },
      { playerId: 'p1', cards: [] },
      { playerId: 'p2', cards: [] },
      { playerId: 'p3', cards: [] },
    ]);

    expect(points.shotBy).toBeNull();
    expect(points.points).toEqual([
      { playerId: 'p0', points: 14 },
      { playerId: 'p1', points: 0 },
      { playerId: 'p2', points: 0 },
      { playerId: 'p3', points: 0 },
    ]);

    const hearts = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].map(
      (rank) => card('hearts', rank as Rank),
    );
    const moon = settlePoints([
      { playerId: 'p0', cards: [...hearts, card('spades', 'Q')] },
      { playerId: 'p1', cards: [] },
      { playerId: 'p2', cards: [] },
      { playerId: 'p3', cards: [] },
    ]);

    expect(moon.shotBy).toBe('p0');
    expect(moon.points.map((pile) => pile.points)).toEqual([0, 26, 26, 26]);
  });
});
