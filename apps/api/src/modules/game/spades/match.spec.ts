import type { Card, Rank, Suit } from '../cards/deck.js';
import {
  bid,
  createMatch,
  playCard,
  settleTeams,
  type Match,
  type Seat,
} from './match.js';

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

function must(result: { ok: true; match: Match } | { ok: false }): Match {
  if (!result.ok) {
    throw new Error('expected a legal move');
  }

  return result.match;
}

describe('spades', () => {
  it('scores nil, a made bid, and a bag penalty', () => {
    const [north] = settleTeams([
      { bids: [3, 0], tricks: [4, 0], score: 0, bags: 9 },
      { bids: [4, 2], tricks: [2, 2], score: 40, bags: 0 },
    ]);

    expect(north).toEqual({ score: 31, bags: 0, delta: 31 });
  });

  it('bids in order, then follows suit and lets spades win', () => {
    let match = createMatch({ players: seats(), leaderId: 'p0', hands: [
      [card('hearts', 'A')],
      [card('hearts', 'K')],
      [card('hearts', '2')],
      [card('spades', '2')],
    ]});

    expect(match.phase.kind).toBe('bid');

    for (const player of match.players) {
      match = must(bid(match, player.id, player.id === 'p2' ? 0 : 1));
    }

    expect(match.phase.kind).toBe('play');
    expect(playCard(match, 'p0', 'spades-2')).toEqual({
      ok: false,
      reason: 'unknown-card',
    });

    match = must(playCard(match, 'p0', 'hearts-A'));
    expect(playCard(match, 'p1', 'spades-2')).toEqual({
      ok: false,
      reason: 'unknown-card',
    });
    match = must(playCard(match, 'p1', 'hearts-K'));

    const follow = createMatch({
      players: seats(),
      leaderId: 'p0',
      hands: [
        [card('hearts', '2'), card('clubs', '3')],
        [card('hearts', '3'), card('clubs', '4')],
        [card('clubs', '5'), card('clubs', '6')],
        [card('clubs', '7'), card('clubs', '8')],
      ],
      bids: [1, 1, 1, 1],
    });
    const led = must(playCard(follow, 'p0', 'hearts-2'));

    expect(playCard(led, 'p1', 'clubs-4')).toEqual({
      ok: false,
      reason: 'follow-suit',
    });

    const broken = createMatch({
      players: seats(),
      leaderId: 'p0',
      hands: [
        [card('clubs', '2'), card('spades', 'A')],
        [card('diamonds', '2')],
        [card('diamonds', '3')],
        [card('diamonds', '4')],
      ],
      bids: [1, 1, 1, 1],
    });

    expect(playCard(broken, 'p0', 'spades-A')).toEqual({
      ok: false,
      reason: 'spades-lead',
    });

    let trick = must(playCard(broken, 'p0', 'clubs-2'));
    trick = must(playCard(trick, 'p1', 'diamonds-2'));
    trick = must(playCard(trick, 'p2', 'diamonds-3'));
    trick = must(playCard(trick, 'p3', 'diamonds-4'));

    expect(trick.currentPlayerId).toBe('p0');
    expect(trick.phase.kind === 'play' && trick.phase.spadesBroken).toBe(false);
  });

  it('lets a trump take the trick', () => {
    let match = createMatch({
      players: seats(),
      leaderId: 'p0',
      hands: [
        [card('hearts', 'A')],
        [card('hearts', 'K')],
        [card('spades', '3')],
        [card('hearts', '2')],
      ],
      bids: [1, 1, 0, 1],
    });

    match = must(playCard(match, 'p0', 'hearts-A'));
    match = must(playCard(match, 'p1', 'hearts-K'));
    match = must(playCard(match, 'p2', 'spades-3'));
    match = must(playCard(match, 'p3', 'hearts-2'));

    expect(match.lastHand).toEqual([
      { playerIds: ['p0', 'p2'], points: -110 },
      { playerIds: ['p1', 'p3'], points: -20 },
    ]);
  });
});
