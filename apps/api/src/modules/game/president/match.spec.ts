import type { Card, Rank, Suit } from '../cards/deck.js';
import { createMatch, pass, play, type Match, type Seat } from './match.js';

function seats(count = 4): Seat[] {
  return Array.from({ length: count }, (_, seat) => ({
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

describe('president', () => {
  it('deals every card, starting with the leader', () => {
    const match = createMatch({
      players: seats(5),
      leaderId: 'p2',
      shuffle: (cards) => [...cards],
    });

    expect(match.currentPlayerId).toBe('p2');
    expect(match.players.map((player) => player.hand.length)).toEqual([
      11, 11, 10, 10, 10,
    ]);
  });

  it('requires a higher set of the same count, and a pass gives the lead back', () => {
    let match = createMatch({
      players: seats(2),
      leaderId: 'p0',
      hands: [
        [card('clubs', '9'), card('diamonds', '9'), card('hearts', '3')],
        [
          card('spades', '9'),
          card('clubs', 'K'),
          card('diamonds', 'K'),
          card('hearts', '4'),
        ],
      ],
    });

    expect(play(match, 'p0', ['clubs-9', 'hearts-3'])).toEqual({
      ok: false,
      reason: 'mixed-rank',
    });

    match = must(play(match, 'p0', ['clubs-9']));
    expect(play(match, 'p1', ['hearts-4'])).toEqual({
      ok: false,
      reason: 'rank-too-low',
    });
    expect(play(match, 'p1', ['clubs-K', 'diamonds-K'])).toEqual({
      ok: false,
      reason: 'wrong-count',
    });

    match = must(pass(match, 'p1'));

    expect(match.phase.kind).toBe('lead');
    expect(match.currentPlayerId).toBe('p0');
  });

  it('ends when a player sheds their last card', () => {
    const match = createMatch({
      players: seats(2),
      leaderId: 'p0',
      hands: [[card('clubs', '3')], [card('clubs', 'A')]],
    });

    expect(must(play(match, 'p0', ['clubs-3'])).phase).toEqual({
      kind: 'finished',
      winnerId: 'p0',
    });
  });
});
