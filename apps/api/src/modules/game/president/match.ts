import { createDeck, type Card, type Rank } from '../cards/deck.js';

export type Seat = {
  id: string;
  nickname: string;
  seat: number;
};

export type Player = Seat & {
  hand: Card[];
};

export type Play = {
  playerId: string;
  cards: Card[];
  rank: Rank;
};

export type Phase =
  | { kind: 'lead' }
  | { kind: 'answer'; play: Play; passed: string[] }
  | { kind: 'finished'; winnerId: string };

export type Match = {
  players: Player[];
  currentPlayerId: string;
  phase: Phase;
  pile: Card[];
};

export type Rejection =
  | 'finished'
  | 'not-your-turn'
  | 'cannot-pass'
  | 'empty-selection'
  | 'too-many-cards'
  | 'mixed-rank'
  | 'unknown-card'
  | 'duplicate-card'
  | 'wrong-count'
  | 'rank-too-low';

export type MoveResult =
  | { ok: true; match: Match }
  | { ok: false; reason: Rejection };

const strength: readonly Rank[] = [
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
  'A',
  '2',
];

export function rejectionMessage(reason: Rejection): string {
  switch (reason) {
    case 'finished':
      return 'This hand is over.';
    case 'not-your-turn':
      return 'Wait for your turn.';
    case 'cannot-pass':
      return 'You have the lead. Play a set.';
    case 'empty-selection':
      return 'Choose at least one card.';
    case 'too-many-cards':
      return 'You can play at most 4 cards.';
    case 'mixed-rank':
      return 'Play cards of one rank.';
    case 'unknown-card':
      return 'Those cards are not in your hand.';
    case 'duplicate-card':
      return 'Each card can be played once.';
    case 'wrong-count':
      return 'Match the number of cards, or play four of a kind.';
    case 'rank-too-low':
      return 'Play an equal or higher rank.';
  }
}

export function rankStrength(rank: Rank): number {
  return strength.indexOf(rank);
}

export function createMatch(input: {
  players: readonly Seat[];
  leaderId: string;
  shuffle?: (cards: readonly Card[]) => Card[];
  hands?: readonly (readonly Card[])[];
}): Match {
  if (input.players.length < 2 || input.players.length > 6) {
    throw new Error('President needs 2 to 6 players.');
  }

  if (!input.hands && (input.players.length < 4 || input.players.length > 6)) {
    throw new Error('President needs 4 to 6 players.');
  }

  const seated = input.players
    .map((player, index) => ({
      ...player,
      hand: [...(input.hands?.[index] ?? [])],
    }))
    .sort((left, right) => left.seat - right.seat);
  const leaderIndex = seated.findIndex((player) => player.id === input.leaderId);

  if (leaderIndex < 0) {
    throw new Error('The leader is not seated.');
  }

  const order = [...seated.slice(leaderIndex), ...seated.slice(0, leaderIndex)];
  const hands = input.hands
    ? null
    : deal(
        order.length,
        input.shuffle ?? ((cards: readonly Card[]) => [...cards]),
      );
  const players = order.map((player, index) => ({
    ...player,
    hand: hands ? (hands[index] ?? []) : player.hand,
  }));
  const leader = players[0];

  if (!leader) {
    throw new Error('The leader is not seated.');
  }

  return {
    players,
    currentPlayerId: leader.id,
    phase: { kind: 'lead' },
    pile: [],
  };
}

export function play(
  match: Match,
  playerId: string,
  cardIds: readonly string[],
): MoveResult {
  if (match.phase.kind === 'finished') {
    return { ok: false, reason: 'finished' };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  if (cardIds.length === 0) {
    return { ok: false, reason: 'empty-selection' };
  }

  if (cardIds.length > 4) {
    return { ok: false, reason: 'too-many-cards' };
  }

  const taken = takeCards(handOf(match, playerId), cardIds);

  if (taken === 'duplicate') {
    return { ok: false, reason: 'duplicate-card' };
  }

  if (taken === 'missing') {
    return { ok: false, reason: 'unknown-card' };
  }

  const rank = taken.cards[0]?.rank;

  if (!rank || taken.cards.some((card) => card.rank !== rank)) {
    return { ok: false, reason: 'mixed-rank' };
  }

  if (match.phase.kind === 'answer') {
    if (taken.cards.length !== match.phase.play.cards.length) {
      return { ok: false, reason: 'wrong-count' };
    }

    if (rankStrength(rank) < rankStrength(match.phase.play.rank)) {
      return { ok: false, reason: 'rank-too-low' };
    }
  }

  const players = replaceHand(match.players, playerId, taken.hand);
  const played: Play = { playerId, cards: taken.cards, rank };

  if (taken.hand.length === 0) {
    return {
      ok: true,
      match: {
        ...match,
        players,
        pile: taken.cards,
        phase: { kind: 'finished', winnerId: playerId },
      },
    };
  }

  const passed = match.phase.kind === 'answer' ? match.phase.passed : [];
  const next = nextEligible(players, playerId, passed, playerId);

  if (!next) {
    return {
      ok: true,
      match: {
        ...match,
        players,
        pile: [],
        currentPlayerId: playerId,
        phase: { kind: 'lead' },
      },
    };
  }

  return {
    ok: true,
    match: {
      ...match,
      players,
      pile: taken.cards,
      currentPlayerId: next,
      phase: { kind: 'answer', play: played, passed },
    },
  };
}

export function pass(match: Match, playerId: string): MoveResult {
  if (match.phase.kind === 'finished') {
    return { ok: false, reason: 'finished' };
  }

  if (match.phase.kind !== 'answer') {
    return { ok: false, reason: 'cannot-pass' };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  const passed = [...match.phase.passed, playerId];
  const next = nextEligible(
    match.players,
    playerId,
    passed,
    match.phase.play.playerId,
  );

  if (!next) {
    return {
      ok: true,
      match: {
        ...match,
        pile: [],
        currentPlayerId: match.phase.play.playerId,
        phase: { kind: 'lead' },
      },
    };
  }

  return {
    ok: true,
    match: {
      ...match,
      currentPlayerId: next,
      phase: { ...match.phase, passed },
    },
  };
}

function deal(
  count: number,
  shuffle: (cards: readonly Card[]) => Card[],
): Card[][] {
  const deck = shuffle(createDeck());
  const hands = Array.from({ length: count }, () => [] as Card[]);

  deck.forEach((card, index) => {
    hands[index % count]?.push(card);
  });

  return hands;
}

function nextEligible(
  players: readonly Player[],
  fromId: string,
  passed: readonly string[],
  ownerId: string,
): string | null {
  const skipped = new Set(passed);
  let index = players.findIndex((player) => player.id === fromId);

  for (let step = 0; step < players.length - 1; step += 1) {
    index = (index + 1) % players.length;
    const candidate = players[index];

    if (!candidate || candidate.id === ownerId || skipped.has(candidate.id)) {
      continue;
    }

    return candidate.id;
  }

  return null;
}

function handOf(match: Match, playerId: string): Card[] {
  return match.players.find((player) => player.id === playerId)?.hand ?? [];
}

function replaceHand(
  players: readonly Player[],
  playerId: string,
  hand: Card[],
): Player[] {
  return players.map((player) =>
    player.id === playerId ? { ...player, hand } : player,
  );
}

function takeCards(
  hand: readonly Card[],
  cardIds: readonly string[],
): { hand: Card[]; cards: Card[] } | 'duplicate' | 'missing' {
  if (new Set(cardIds).size !== cardIds.length) {
    return 'duplicate';
  }

  const cards: Card[] = [];

  for (const id of cardIds) {
    const card = hand.find((item) => item.id === id);

    if (!card) {
      return 'missing';
    }

    cards.push(card);
  }

  const chosen = new Set(cardIds);

  return {
    hand: hand.filter((card) => !chosen.has(card.id)),
    cards,
  };
}
