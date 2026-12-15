import type { Card, Rank, Suit } from '../cards/deck.js';
import {
  ask,
  createMatch,
  guessCount,
  nameSuits,
  type Match,
  type Seat,
} from './match.js';
import { viewFor } from './view.js';

const keepOrder = (cards: readonly Card[]) => [...cards];

function seats(count = 2): Seat[] {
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

describe('books', () => {
  it('deals 4 cards each by default and leaves the rest in the stock', () => {
    const match = createMatch({
      players: seats(3),
      leaderId: 'p1',
      shuffle: keepOrder,
    });

    expect(match.players.map((player) => player.id)).toEqual(['p1', 'p2', 'p0']);
    expect(match.players.map((player) => player.hand.length)).toEqual([4, 4, 4]);
    expect(match.stock).toHaveLength(40);
    expect(match.currentPlayerId).toBe('p1');
    expect(match.phase).toEqual({ kind: 'play', ask: null });
  });

  it('lays a book on the deal and ends the hand when that empties a hand', () => {
    const match = createMatch({
      players: seats(),
      leaderId: 'p0',
      hands: [
        [
          card('clubs', 'K'),
          card('diamonds', 'K'),
          card('hearts', 'K'),
          card('spades', 'K'),
        ],
        [card('clubs', '2')],
      ],
      stock: [card('diamonds', '2')],
    });

    expect(match.phase).toEqual({ kind: 'finished', winnerId: 'p0' });
    expect(match.players[0]?.books).toEqual(['K']);
    expect(match.players[0]?.hand).toEqual([]);
  });

  it('asks in three steps and gives the cards when the suits match', () => {
    let match = createMatch({
      players: seats(),
      leaderId: 'p0',
      hands: [
        [card('clubs', 'K'), card('diamonds', '7')],
        [card('hearts', 'K'), card('spades', 'K'), card('clubs', '2')],
      ],
      stock: [card('diamonds', '2')],
    });

    match = must(ask(match, 'p0', 'p1', 'K'));
    expect(match.phase).toEqual({
      kind: 'play',
      ask: { step: 'count', targetId: 'p1', rank: 'K' },
    });
    expect(match.phase.kind === 'play' ? match.phase.ask : null).not.toHaveProperty(
      'count',
    );

    match = must(guessCount(match, 'p0', 2));
    expect(match.phase).toEqual({
      kind: 'play',
      ask: { step: 'suits', targetId: 'p1', rank: 'K', count: 2 },
    });

    match = must(nameSuits(match, 'p0', ['spades', 'hearts']));

    expect(match.currentPlayerId).toBe('p0');
    expect(match.phase).toEqual({ kind: 'play', ask: null });
    expect(match.last).toMatchObject({
      kind: 'hit',
      askerId: 'p0',
      targetId: 'p1',
      rank: 'K',
    });
    expect(match.players[0]?.hand.map((item) => item.id).sort()).toEqual([
      'clubs-K',
      'diamonds-7',
      'hearts-K',
      'spades-K',
    ]);
    expect(match.players[1]?.hand.map((item) => item.id)).toEqual(['clubs-2']);

    const seen = viewFor(match, 'p1');
    expect(seen?.last?.kind === 'hit' ? seen.last.cards.map((item) => item.id) : []).toEqual([
      'hearts-K',
      'spades-K',
    ]);
    expect(seen?.you.hand.map((item) => item.id)).toEqual(['clubs-2']);
    expect(seen?.players.find((player) => player.id === 'p0')?.cardCount).toBe(4);
  });

  it('draws one private card and passes the turn when any answer is no', () => {
    const opened = createMatch({
      players: seats(),
      leaderId: 'p0',
      hands: [
        [card('clubs', 'K'), card('diamonds', '7')],
        [card('hearts', 'K'), card('spades', 'K')],
      ],
      stock: [card('diamonds', '2'), card('clubs', '3')],
    });

    const none = must(ask(opened, 'p0', 'p1', '7'));
    expect(none.currentPlayerId).toBe('p1');
    expect(none.last).toMatchObject({ kind: 'miss', step: 'any', drew: true });
    expect(none.players[0]?.hand.map((item) => item.id)).toEqual([
      'clubs-K',
      'diamonds-7',
      'diamonds-2',
    ]);
    expect(viewFor(none, 'p1')?.last).toEqual(none.last);
    expect(viewFor(none, 'p1')?.you.hand.map((item) => item.id)).toEqual([
      'hearts-K',
      'spades-K',
    ]);

    const wrongCount = must(
      guessCount(must(ask(opened, 'p0', 'p1', 'K')), 'p0', 1),
    );
    expect(wrongCount.last).toMatchObject({ kind: 'miss', step: 'count', drew: true });
    expect(wrongCount.currentPlayerId).toBe('p1');
    expect(wrongCount.players[0]?.hand).toHaveLength(3);

    const wrongSuits = must(
      nameSuits(
        must(guessCount(must(ask(opened, 'p0', 'p1', 'K')), 'p0', 2)),
        'p0',
        ['clubs', 'hearts'],
      ),
    );
    expect(wrongSuits.last).toMatchObject({ kind: 'miss', step: 'suits', drew: true });
    expect(wrongSuits.currentPlayerId).toBe('p1');
  });

  it('lays a book after a perfect call and ends the hand when the other hand is empty', () => {
    const match = must(
      nameSuits(
        must(
          guessCount(
            must(
              ask(
                createMatch({
                  players: seats(),
                  leaderId: 'p0',
                  hands: [
                    [card('clubs', 'K'), card('diamonds', 'K'), card('clubs', '2')],
                    [card('hearts', 'K'), card('spades', 'K')],
                  ],
                  stock: [card('diamonds', '2')],
                }),
                'p0',
                'p1',
                'K',
              ),
            ),
            'p0',
            2,
          ),
        ),
        'p0',
        ['hearts', 'spades'],
      ),
    );

    expect(match.currentPlayerId).toBe('p0');
    expect(match.players[0]?.books).toEqual(['K']);
    expect(match.players[0]?.hand.map((item) => item.id)).toEqual(['clubs-2']);
    expect(match.players[1]?.hand).toEqual([]);
    expect(match.phase).toEqual({ kind: 'finished', winnerId: 'p0' });
  });

  it('ends the hand when a draw is required and the stock is empty', () => {
    const match = must(
      ask(
        createMatch({
          players: seats(),
          leaderId: 'p0',
          hands: [[card('clubs', 'K')], [card('clubs', '2')]],
          stock: [],
        }),
        'p0',
        'p1',
        'K',
      ),
    );

    expect(match.last).toMatchObject({ kind: 'miss', drew: false });
    expect(match.phase.kind).toBe('finished');
    expect(match.players[0]?.hand).toEqual([card('clubs', 'K')]);
    expect(match.stock).toEqual([]);
  });

  it('breaks a tie by the earliest seat', () => {
    const match = must(
      ask(
        createMatch({
          players: [
            { id: 'p1', nickname: 'Grace', seat: 1 },
            { id: 'p0', nickname: 'Ada', seat: 0 },
          ],
          leaderId: 'p1',
          hands: [[card('clubs', 'K')], [card('clubs', '2')]],
          stock: [],
        }),
        'p1',
        'p0',
        'K',
      ),
    );

    expect(match.phase).toEqual({ kind: 'finished', winnerId: 'p0' });
  });

  it('rejects an ask for yourself, a rank you do not hold, or a move out of turn', () => {
    const match = createMatch({
      players: seats(),
      leaderId: 'p0',
      hands: [[card('clubs', 'K')], [card('hearts', 'K')]],
      stock: [card('clubs', '2')],
    });

    expect(ask(match, 'p0', 'p0', 'K')).toEqual({ ok: false, reason: 'yourself' });
    expect(ask(match, 'p0', 'p1', '7')).toEqual({
      ok: false,
      reason: 'rank-not-held',
    });
    expect(ask(match, 'p1', 'p0', 'K')).toEqual({
      ok: false,
      reason: 'not-your-turn',
    });
    expect(guessCount(match, 'p0', 1)).toEqual({
      ok: false,
      reason: 'not-counting',
    });
    expect(nameSuits(match, 'p0', ['hearts'])).toEqual({
      ok: false,
      reason: 'not-naming',
    });

    const counting = must(ask(match, 'p0', 'p1', 'K'));
    expect(guessCount(counting, 'p0', 4)).toEqual({ ok: false, reason: 'bad-count' });
    const naming = must(guessCount(counting, 'p0', 1));
    expect(nameSuits(naming, 'p0', ['hearts', 'hearts'])).toEqual({
      ok: false,
      reason: 'bad-suits',
    });
  });
});
