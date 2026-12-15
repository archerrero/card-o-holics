import {
  createDeck,
  ranks,
  suits,
  type Card,
  type Rank,
  type Suit,
} from '../cards/deck.js';

export type Seat = {
  id: string;
  nickname: string;
  seat: number;
};

export type Player = Seat & {
  hand: Card[];
  books: Rank[];
};

export type OpenAsk =
  | { step: 'count'; targetId: string; rank: Rank }
  | { step: 'suits'; targetId: string; rank: Rank; count: number };

export type AskStep = 'any' | 'count' | 'suits';

export type LastAsk =
  | {
      kind: 'miss';
      askerId: string;
      targetId: string;
      rank: Rank;
      step: AskStep;
      drew: boolean;
    }
  | {
      kind: 'hit';
      askerId: string;
      targetId: string;
      rank: Rank;
      cards: Card[];
    };

export type Phase =
  | { kind: 'play'; ask: OpenAsk | null }
  | { kind: 'finished'; winnerId: string };

export type Match = {
  players: Player[];
  stock: Card[];
  currentPlayerId: string;
  phase: Phase;
  last: LastAsk | null;
};

export type Rejection =
  | 'finished'
  | 'not-your-turn'
  | 'not-asking'
  | 'not-counting'
  | 'not-naming'
  | 'yourself'
  | 'unknown-player'
  | 'unknown-rank'
  | 'rank-not-held'
  | 'bad-count'
  | 'bad-suits';

export type MoveResult =
  | { ok: true; match: Match }
  | { ok: false; reason: Rejection };

export function rejectionMessage(reason: Rejection): string {
  switch (reason) {
    case 'finished':
      return 'This hand is over.';
    case 'not-your-turn':
      return 'Wait for your turn.';
    case 'not-asking':
      return 'Finish this ask first.';
    case 'not-counting':
      return 'Guess how many cards they have.';
    case 'not-naming':
      return 'Name the suits.';
    case 'yourself':
      return 'Ask someone else.';
    case 'unknown-player':
      return 'That player is not at the table.';
    case 'unknown-rank':
      return 'Ask for a rank.';
    case 'rank-not-held':
      return 'Ask for a rank you hold.';
    case 'bad-count':
      return 'Guess 1, 2, or 3.';
    case 'bad-suits':
      return 'Name each of those suits once.';
  }
}

export function createMatch(input: {
  players: readonly Seat[];
  leaderId: string;
  cardsEach?: number;
  shuffle?: (cards: readonly Card[]) => Card[];
  hands?: readonly (readonly Card[])[];
  stock?: readonly Card[];
}): Match {
  if (input.players.length < 2 || input.players.length > 6) {
    throw new Error('Books needs 2 to 6 players.');
  }

  const ordered = turnOrder(input.players, input.leaderId);
  const dealt = input.hands
    ? dealtFrom(ordered, input.hands, input.stock ?? [])
    : deal(ordered, input.cardsEach ?? 4, input.shuffle);
  const players = layBooks(dealt.players);
  const match: Match = {
    players,
    stock: dealt.stock,
    currentPlayerId: ordered[0]?.id ?? input.leaderId,
    phase: { kind: 'play', ask: null },
    last: null,
  };

  if (players.some((player) => player.hand.length === 0)) {
    return finish(match);
  }

  return match;
}

export function ask(
  match: Match,
  playerId: string,
  targetId: string,
  rank: string,
): MoveResult {
  if (match.phase.kind === 'finished') {
    return { ok: false, reason: 'finished' };
  }

  if (match.phase.ask) {
    return { ok: false, reason: 'not-asking' };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  if (!isRank(rank)) {
    return { ok: false, reason: 'unknown-rank' };
  }

  if (targetId === playerId) {
    return { ok: false, reason: 'yourself' };
  }

  const target = match.players.find((player) => player.id === targetId);
  const asker = match.players.find((player) => player.id === playerId);

  if (!target) {
    return { ok: false, reason: 'unknown-player' };
  }

  if (!asker?.hand.some((card) => card.rank === rank)) {
    return { ok: false, reason: 'rank-not-held' };
  }

  if (!target.hand.some((card) => card.rank === rank)) {
    return { ok: true, match: drawOne(match, 'any', targetId, rank) };
  }

  return {
    ok: true,
    match: {
      ...match,
      last: null,
      phase: { kind: 'play', ask: { step: 'count', targetId, rank } },
    },
  };
}

export function guessCount(
  match: Match,
  playerId: string,
  count: number,
): MoveResult {
  if (match.phase.kind !== 'play' || match.phase.ask?.step !== 'count') {
    return {
      ok: false,
      reason: match.phase.kind === 'finished' ? 'finished' : 'not-counting',
    };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  if (count !== 1 && count !== 2 && count !== 3) {
    return { ok: false, reason: 'bad-count' };
  }

  const open = match.phase.ask;
  const target = match.players.find((player) => player.id === open.targetId);
  const held = target?.hand.filter((card) => card.rank === open.rank).length ?? 0;

  if (held !== count) {
    return { ok: true, match: drawOne(match, 'count', open.targetId, open.rank) };
  }

  return {
    ok: true,
    match: {
      ...match,
      phase: {
        kind: 'play',
        ask: { step: 'suits', targetId: open.targetId, rank: open.rank, count },
      },
    },
  };
}

export function nameSuits(
  match: Match,
  playerId: string,
  named: readonly string[],
): MoveResult {
  if (match.phase.kind !== 'play' || match.phase.ask?.step !== 'suits') {
    return {
      ok: false,
      reason: match.phase.kind === 'finished' ? 'finished' : 'not-naming',
    };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  const open = match.phase.ask;

  if (!exactShape(named, open.count)) {
    return { ok: false, reason: 'bad-suits' };
  }

  const target = match.players.find((player) => player.id === open.targetId);
  const held = target?.hand.filter((card) => card.rank === open.rank) ?? [];
  const have = new Set(held.map((card) => card.suit));
  const exact =
    named.length === have.size && named.every((suit) => have.has(suit));

  if (!exact) {
    return { ok: true, match: drawOne(match, 'suits', open.targetId, open.rank) };
  }

  return { ok: true, match: give(match, open.targetId, open.rank) };
}

function deal(
  players: readonly Seat[],
  cardsEach: number,
  shuffle: ((cards: readonly Card[]) => Card[]) | undefined,
): { players: Player[]; stock: Card[] } {
  if (!Number.isInteger(cardsEach) || cardsEach < 1 || cardsEach > 7) {
    throw new Error('Deal 1 to 7 cards each.');
  }

  if (cardsEach * players.length > 52) {
    throw new Error('The deck cannot cover that many cards.');
  }

  const deck = (shuffle ?? ((cards: readonly Card[]) => [...cards]))(createDeck());
  const hands = players.map(() => [] as Card[]);
  let index = 0;

  for (let round = 0; round < cardsEach; round += 1) {
    for (const hand of hands) {
      const card = deck[index];
      index += 1;

      if (!card) {
        throw new Error('The deck cannot cover that many cards.');
      }

      hand.push(card);
    }
  }

  return {
    players: players.map((player, seat) => ({
      ...player,
      hand: hands[seat] ?? [],
      books: [],
    })),
    stock: deck.slice(index),
  };
}

function dealtFrom(
  players: readonly Seat[],
  hands: readonly (readonly Card[])[],
  stock: readonly Card[],
): { players: Player[]; stock: Card[] } {
  if (hands.length !== players.length) {
    throw new Error('Each seat needs a hand.');
  }

  return {
    players: players.map((player, index) => ({
      ...player,
      hand: [...(hands[index] ?? [])],
      books: [],
    })),
    stock: [...stock],
  };
}

function layBooks(players: readonly Player[]): Player[] {
  return players.map((player) => {
    const books = [...player.books];
    let hand = player.hand;

    for (const rank of ranks) {
      const ofRank = hand.filter((card) => card.rank === rank);

      if (ofRank.length < 4) {
        continue;
      }

      const laid = new Set(ofRank.slice(0, 4).map((card) => card.id));
      hand = hand.filter((card) => !laid.has(card.id));

      if (!books.includes(rank)) {
        books.push(rank);
      }
    }

    return { ...player, hand, books };
  });
}

function drawOne(
  match: Match,
  step: AskStep,
  targetId: string,
  rank: Rank,
): Match {
  const askerId = match.currentPlayerId;
  const [drawn, ...stock] = match.stock;
  const players = drawn
    ? layBooks(
        match.players.map((player) =>
          player.id === askerId
            ? { ...player, hand: [...player.hand, drawn] }
            : player,
        ),
      )
    : match.players;
  const next: Match = {
    ...match,
    players,
    stock: drawn ? stock : match.stock,
    phase: { kind: 'play', ask: null },
    last: { kind: 'miss', askerId, targetId, rank, step, drew: drawn !== undefined },
  };

  if (!drawn || players.some((player) => player.hand.length === 0)) {
    return finish(next);
  }

  return { ...next, currentPlayerId: nextPlayerId(next) };
}

function give(match: Match, targetId: string, rank: Rank): Match {
  const askerId = match.currentPlayerId;
  const target = match.players.find((player) => player.id === targetId);
  const cards = target?.hand.filter((card) => card.rank === rank) ?? [];
  const moving = new Set(cards.map((card) => card.id));
  const players = layBooks(
    match.players.map((player) => {
      if (player.id === targetId) {
        return { ...player, hand: player.hand.filter((card) => !moving.has(card.id)) };
      }

      if (player.id === askerId) {
        return { ...player, hand: [...player.hand, ...cards] };
      }

      return player;
    }),
  );
  const next: Match = {
    ...match,
    players,
    phase: { kind: 'play', ask: null },
    last: { kind: 'hit', askerId, targetId, rank, cards },
  };

  if (players.some((player) => player.hand.length === 0)) {
    return finish(next);
  }

  return next;
}

function finish(match: Match): Match {
  const winnerId = winnerOf(match.players);

  return {
    ...match,
    currentPlayerId: winnerId,
    phase: { kind: 'finished', winnerId },
  };
}

function winnerOf(players: readonly Player[]): string {
  let winner = players[0];

  if (!winner) {
    throw new Error('Books needs a player.');
  }

  for (const player of players) {
    if (
      player.books.length > winner.books.length ||
      (player.books.length === winner.books.length && player.seat < winner.seat)
    ) {
      winner = player;
    }
  }

  return winner.id;
}

function nextPlayerId(match: Match): string {
  const index = match.players.findIndex(
    (player) => player.id === match.currentPlayerId,
  );
  const next = match.players[(index + 1) % match.players.length];

  return next?.id ?? match.currentPlayerId;
}

function turnOrder(players: readonly Seat[], leaderId: string): Seat[] {
  const sorted = [...players].sort((left, right) => left.seat - right.seat);
  const start = sorted.findIndex((player) => player.id === leaderId);

  if (start < 0) {
    throw new Error('The leader is not seated.');
  }

  return [...sorted.slice(start), ...sorted.slice(0, start)];
}

function exactShape(named: readonly string[], count: number): named is Suit[] {
  return (
    named.length === count &&
    new Set(named).size === named.length &&
    named.every(isSuit)
  );
}

function isRank(value: string): value is Rank {
  return (ranks as readonly string[]).includes(value);
}

function isSuit(value: string): value is Suit {
  return (suits as readonly string[]).includes(value);
}
