import { createDeck, type Card, type Rank } from './cards.js';
import {
  callBluff,
  createMatch,
  play,
  type Match,
  type Seat,
} from './match.js';
import { viewFor } from './view.js';

const keepOrder = (cards: readonly Card[]) => [...cards];

function seats(count: number): Seat[] {
  return Array.from({ length: count }, (_, seat) => ({
    id: `p${seat}`,
    nickname: `Player ${seat}`,
    seat,
  }));
}

function dealt(count: number, leaderId = 'p0'): Match {
  return createMatch({
    players: seats(count),
    leaderId,
    shuffle: keepOrder,
  });
}

function cardsOf(match: Match, playerId: string): Card[] {
  return match.players.find((player) => player.id === playerId)?.hand ?? [];
}

function card(hand: readonly Card[], rank: Rank, nth = 0): Card {
  const found = hand.filter((candidate) => candidate.rank === rank)[nth];

  if (!found) {
    throw new Error(`No ${rank} at index ${nth}`);
  }

  return found;
}

function mustPlay(
  match: Match,
  playerId: string,
  cardIds: readonly string[],
  rank: string,
): Match {
  const result = play(match, playerId, cardIds, rank);

  if (!result.ok) {
    throw new Error(result.reason);
  }

  return result.match;
}

describe('dealing', () => {
  it('splits a deck evenly and starts the leader on twos', () => {
    const match = dealt(4, 'p2');

    expect(match.players.map((player) => player.id)).toEqual([
      'p2',
      'p3',
      'p0',
      'p1',
    ]);
    expect(match.players.map((player) => player.hand.length)).toEqual([
      13, 13, 13, 13,
    ]);
    expect(match.currentPlayerId).toBe('p2');
    expect(match.suggestedRank).toBe('2');
    expect(match.pile).toEqual([]);
  });

  it('gives leftover cards to the leader and the following seats', () => {
    expect(dealt(3).players.map((player) => player.hand.length)).toEqual([
      18, 17, 17,
    ]);
    expect(dealt(6).players.map((player) => player.hand.length)).toEqual([
      9, 9, 9, 9, 8, 8,
    ]);
    expect(createDeck()).toHaveLength(52);
  });
});

describe('play', () => {
  it('rejects an ace announcement and a sixth card', () => {
    const match = dealt(2);
    const hand = cardsOf(match, 'p0');
    const ace = card(hand, 'A');

    expect(play(match, 'p0', [ace.id], 'A')).toEqual({
      ok: false,
      reason: 'ace-rank',
    });
    expect(
      play(
        match,
        'p0',
        hand.slice(0, 6).map((item) => item.id),
        '2',
      ),
    ).toEqual({ ok: false, reason: 'too-many-cards' });
    expect(play(match, 'p1', [cardsOf(match, 'p1')[0]?.id ?? ''], '2')).toEqual(
      {
        ok: false,
        reason: 'not-your-turn',
      },
    );
  });

  it('lets a player claim another rank with only aces', () => {
    const match = dealt(2);
    const aces = cardsOf(match, 'p0').filter((item) => item.rank === 'A');
    const next = mustPlay(
      match,
      'p0',
      aces.map((item) => item.id),
      '7',
    );

    expect(next.phase).toMatchObject({
      kind: 'answer',
      play: { playerId: 'p0', rank: '7', cards: aces },
    });
    expect(next.pile.map((item) => item.id)).toEqual(
      aces.map((item) => item.id),
    );
    expect(next.currentPlayerId).toBe('p1');
    expect(next.suggestedRank).toBe('7');
  });

  it('stacks the next play on top in the arranged order', () => {
    const match = dealt(2);
    const first = cardsOf(match, 'p0').slice(0, 2);
    const afterLead = mustPlay(
      match,
      'p0',
      [first[1]?.id ?? '', first[0]?.id ?? ''],
      'K',
    );
    const second = cardsOf(afterLead, 'p1').slice(0, 1);
    const afterAnswer = mustPlay(
      afterLead,
      'p1',
      second.map((item) => item.id),
      'K',
    );

    expect(afterAnswer.pile.map((item) => item.id)).toEqual([
      first[1]?.id,
      first[0]?.id,
      second[0]?.id,
    ]);
    expect(afterAnswer.suggestedRank).toBe('K');
    expect(
      play(
        afterLead,
        'p1',
        second.map((item) => item.id),
        '4',
      ),
    ).toEqual({ ok: false, reason: 'continued-rank' });
    expect(afterAnswer.currentPlayerId).toBe('p0');
  });
});

describe('bluff', () => {
  it('opens the chosen card and gives a lie back to the previous player', () => {
    const match = dealt(2);
    const hand = cardsOf(match, 'p0');
    const seven = card(hand, '7');
    const ace = card(hand, 'A');
    const claimed = mustPlay(match, 'p0', [seven.id, ace.id], '7');
    const yours = viewFor(claimed, 'p0');
    const theirs = viewFor(claimed, 'p1');

    expect(yours?.claim?.cards.map((item) => item.card?.id)).toEqual([
      seven.id,
      ace.id,
    ]);
    expect(theirs?.claim?.cards.map((item) => item.card)).toEqual([null, null]);
    expect(theirs?.claim?.cards.map((item) => item.id)).toEqual([
      seven.id,
      ace.id,
    ]);
    expect(theirs?.buried).toEqual([]);

    const result = callBluff(claimed, 'p1', ace.id);

    if (!result.ok) {
      throw new Error(result.reason);
    }

    const taker = cardsOf(result.match, 'p0');

    expect(result.match.lastReveal).toMatchObject({
      card: ace,
      matched: false,
      takerId: 'p0',
      callerId: 'p1',
    });
    expect(taker.slice(-2).map((item) => item.id)).toEqual([seven.id, ace.id]);
    expect(result.match.pile).toEqual([]);
    expect(result.match.phase).toEqual({ kind: 'lead' });
    expect(result.match.currentPlayerId).toBe('p1');
    expect(result.match.suggestedRank).toBe('2');
    expect(callBluff(match, 'p0', ace.id)).toEqual({
      ok: false,
      reason: 'not-answering',
    });
    expect(callBluff(claimed, 'p0', ace.id)).toEqual({
      ok: false,
      reason: 'not-your-turn',
    });
    expect(callBluff(claimed, 'p1', 'clubs-2')).toEqual({
      ok: false,
      reason: 'not-in-play',
    });
  });

  it('opens a card under the top when that card is chosen', () => {
    const match = dealt(2);
    const hand = cardsOf(match, 'p0');
    const seven = card(hand, '7');
    const ace = card(hand, 'A');
    const claimed = mustPlay(match, 'p0', [seven.id, ace.id], '7');
    const result = callBluff(claimed, 'p1', seven.id);

    if (!result.ok) {
      throw new Error(result.reason);
    }

    expect(result.match.lastReveal).toMatchObject({
      card: seven,
      matched: true,
      takerId: 'p1',
    });
    expect(result.match.currentPlayerId).toBe('p0');
  });

  it('gives a true top card to the caller, then the following seat leads', () => {
    const match = dealt(3);
    const seven = card(cardsOf(match, 'p0'), '7');
    const claimed = mustPlay(match, 'p0', [seven.id], '7');
    const result = callBluff(claimed, 'p1', seven.id);

    if (!result.ok) {
      throw new Error(result.reason);
    }

    expect(result.match.lastReveal?.matched).toBe(true);
    expect(cardsOf(result.match, 'p1').at(-1)?.id).toBe(seven.id);
    expect(result.match.currentPlayerId).toBe('p2');
    expect(
      viewFor(result.match, 'p2')?.you.hand.some(
        (item) => item.id === seven.id,
      ),
    ).toBe(false);
    expect(viewFor(result.match, 'p2')?.reveal?.card.id).toBe(seven.id);
  });

  it('ends the hand when the next player covers an empty hand', () => {
    let match = dealt(2);

    while (cardsOf(match, 'p0').length > 1) {
      const leadCard = cardsOf(match, 'p0')[0];
      const answerCard = cardsOf(match, 'p1')[0];

      if (!leadCard || !answerCard) {
        break;
      }

      match = mustPlay(match, 'p0', [leadCard.id], '2');
      match = mustPlay(match, 'p1', [answerCard.id], '2');
    }

    const last = cardsOf(match, 'p0')[0];

    if (!last) {
      throw new Error('missing last card');
    }

    const claimed = mustPlay(match, 'p0', [last.id], '2');
    const cover = cardsOf(claimed, 'p1')[0];

    if (!cover) {
      throw new Error('missing cover');
    }

    const finished = mustPlay(claimed, 'p1', [cover.id], '2');

    expect(finished.phase).toEqual({ kind: 'finished', winnerId: 'p0' });
    expect(cardsOf(finished, 'p0')).toEqual([]);
    expect(play(finished, 'p1', [cover.id], '2')).toEqual({
      ok: false,
      reason: 'finished',
    });
  });

  it('returns a caught last play and lets the caller lead', () => {
    let match = dealt(2);
    const kept = cardsOf(match, 'p0').at(-1);
    const claim = kept?.rank === '2' ? '3' : '2';

    while (cardsOf(match, 'p0').length > 1) {
      const leadCard = cardsOf(match, 'p0')[0];
      const answerCard = cardsOf(match, 'p1')[0];

      if (!leadCard || !answerCard) {
        break;
      }

      match = mustPlay(match, 'p0', [leadCard.id], claim);
      match = mustPlay(match, 'p1', [answerCard.id], claim);
    }

    const last = cardsOf(match, 'p0')[0];

    if (!last || last.rank === claim) {
      throw new Error('expected a last card that does not match the claim');
    }

    const claimed = mustPlay(match, 'p0', [last.id], claim);
    const result = callBluff(claimed, 'p1', last.id);

    if (!result.ok) {
      throw new Error(result.reason);
    }

    expect(result.match.phase).toEqual({ kind: 'lead' });
    expect(result.match.currentPlayerId).toBe('p1');
    expect(
      cardsOf(result.match, 'p0').some((item) => item.id === last.id) ||
        result.match.discarded.some((item) => item.id === last.id),
    ).toBe(true);
  });

  it('awards the hand when the opened last card matches', () => {
    let match = dealt(2);
    const winningRank = card(cardsOf(match, 'p0'), 'K');

    while (cardsOf(match, 'p0').some((item) => item.id !== winningRank.id)) {
      const leadCard = cardsOf(match, 'p0').find(
        (item) => item.id !== winningRank.id,
      );
      const answerCard = cardsOf(match, 'p1')[0];

      if (!leadCard || !answerCard) {
        break;
      }

      match = mustPlay(match, 'p0', [leadCard.id], 'K');
      match = mustPlay(match, 'p1', [answerCard.id], 'K');
    }

    const claimed = mustPlay(match, 'p0', [winningRank.id], 'K');
    const result = callBluff(claimed, 'p1', winningRank.id);

    if (!result.ok) {
      throw new Error(result.reason);
    }

    expect(result.match.phase).toEqual({ kind: 'finished', winnerId: 'p0' });
    expect(
      cardsOf(result.match, 'p1').some((item) => item.id === winningRank.id) ||
        result.match.discarded.some((item) => item.id === winningRank.id),
    ).toBe(true);
    expect(
      viewFor(result.match, 'p1')?.players.find((player) => player.id === 'p0'),
    ).toMatchObject({ cardCount: 0 });
    expect(viewFor(result.match, 'p0')?.you.hand).toEqual([]);
  });
});

describe('discarded sets', () => {
  it('removes every suit of a rank and keeps four aces', () => {
    const kings = createDeck().filter((item) => item.rank === 'K');
    const aces = createDeck().filter((item) => item.rank === 'A');
    const match = createMatch({
      players: seats(2),
      leaderId: 'p0',
      shuffle: () => place(2, 0, [...kings, ...aces]),
    });
    const hand = cardsOf(match, 'p0');

    expect(hand.some((item) => item.rank === 'K')).toBe(false);
    expect(hand.filter((item) => item.rank === 'A')).toHaveLength(4);
    expect(match.discarded.filter((item) => item.rank === 'K')).toHaveLength(4);
    expect(match.suggestedRank).toBe('2');
    expect(match.discarded.some((item) => item.rank === 'A')).toBe(false);
    expect(viewFor(match, 'p1')?.discarded.map((item) => item.id)).toEqual(
      match.discarded.map((item) => item.id),
    );
    expect(
      viewFor(match, 'p1')?.players.find((player) => player.id === 'p0'),
    ).toMatchObject({ cardCount: hand.length });
  });

  it('discards a set completed by picking up the pile', () => {
    const kings = createDeck().filter((item) => item.rank === 'K');
    const leadKing = kings[0];
    const held = kings.slice(1);

    if (!leadKing) {
      throw new Error('missing king');
    }

    const match = createMatch({
      players: seats(2),
      leaderId: 'p0',
      shuffle: () => place(2, 0, [leadKing], 1, held),
    });
    const claimed = mustPlay(match, 'p0', [leadKing.id], 'K');
    const result = callBluff(claimed, 'p1', leadKing.id);

    if (!result.ok) {
      throw new Error(result.reason);
    }

    expect(cardsOf(result.match, 'p1').some((item) => item.rank === 'K')).toBe(
      false,
    );
    expect(
      result.match.discarded
        .filter((item) => item.rank === 'K')
        .map((item) => item.id)
        .sort(),
    ).toEqual(kings.map((item) => item.id).sort());
    expect(result.match.phase).toEqual({ kind: 'lead' });
  });

  it('skips a discarded rank when a new lead names one', () => {
    const twos = createDeck().filter((item) => item.rank === '2');
    const match = createMatch({
      players: seats(2),
      leaderId: 'p0',
      shuffle: () => place(2, 0, twos),
    });
    const ace = cardsOf(match, 'p0').find((item) => item.rank === 'A');

    if (!ace) {
      throw new Error('missing ace');
    }

    expect(match.discarded.filter((item) => item.rank === '2')).toHaveLength(4);
    expect(match.suggestedRank).not.toBe('2');
    expect(
      match.discarded.some((item) => item.rank === match.suggestedRank),
    ).toBe(false);
    expect(play(match, 'p0', [ace.id], '2')).toEqual({
      ok: false,
      reason: 'discarded-rank',
    });

    const claimed = mustPlay(match, 'p0', [ace.id], match.suggestedRank);
    const result = callBluff(claimed, 'p1', ace.id);

    if (!result.ok) {
      throw new Error(result.reason);
    }

    expect(result.match.phase).toEqual({ kind: 'lead' });
    expect(result.match.suggestedRank).not.toBe('2');
    expect(
      result.match.discarded.some(
        (item) => item.rank === result.match.suggestedRank,
      ),
    ).toBe(false);
  });

  it('ends the hand when a discarded set empties it', () => {
    const deck = createDeck();
    const kings = deck.filter((item) => item.rank === 'K');
    const queens = deck.filter((item) => item.rank === 'Q');
    const match = createMatch({
      players: seats(6),
      leaderId: 'p0',
      shuffle: () => place(6, 4, [...kings, ...queens]),
    });

    expect(cardsOf(match, 'p4')).toEqual([]);
    expect(match.phase).toEqual({ kind: 'finished', winnerId: 'p4' });
    expect(match.discarded).toHaveLength(8);
  });
});

function place(
  count: number,
  seat: number,
  wanted: readonly Card[],
  extraSeat?: number,
  extra?: readonly Card[],
): Card[] {
  const assigned = [
    ...wanted.map((card) => ({ seat, card })),
    ...(extra ?? []).map((card) => ({ seat: extraSeat ?? seat, card })),
  ];
  const taken = new Set(assigned.map((item) => item.card.id));
  const rest = createDeck().filter((card) => !taken.has(card.id));
  const slots: Array<Card | undefined> = Array.from(
    { length: 52 },
    () => undefined,
  );
  const cursors = Array.from({ length: count }, () => 0);
  const indices = Array.from({ length: count }, () => [] as number[]);

  for (let index = 0; index < 52; index += 1) {
    indices[index % count]?.push(index);
  }

  for (const item of assigned) {
    const cursor = cursors[item.seat] ?? 0;
    const index = indices[item.seat]?.[cursor];
    cursors[item.seat] = cursor + 1;

    if (index === undefined) {
      throw new Error('That seat cannot hold those cards.');
    }

    slots[index] = item.card;
  }

  let restIndex = 0;

  for (let index = 0; index < slots.length; index += 1) {
    if (slots[index]) {
      continue;
    }

    const card = rest[restIndex];
    restIndex += 1;

    if (!card) {
      throw new Error('The deck ran out.');
    }

    slots[index] = card;
  }

  return slots.filter((card): card is Card => card !== undefined);
}
