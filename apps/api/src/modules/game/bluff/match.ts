import {
  claimRanks,
  createDeck,
  isClaimRank,
  suits,
  type Card,
  type ClaimRank,
} from './cards.js';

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
  rank: ClaimRank;
  cards: Card[];
};

export type Reveal = {
  card: Card;
  matched: boolean;
  takerId: string;
  callerId: string;
  previousPlayerId: string;
};

export type Phase =
  | { kind: 'lead' }
  | { kind: 'answer'; play: Play }
  | { kind: 'finished'; winnerId: string };

export type Match = {
  players: Player[];
  currentPlayerId: string;
  pile: Card[];
  phase: Phase;
  suggestedRank: ClaimRank;
  lastReveal: Reveal | null;
  discarded: Card[];
};

export type Rejection =
  | 'finished'
  | 'not-your-turn'
  | 'not-answering'
  | 'empty-selection'
  | 'too-many-cards'
  | 'duplicate-card'
  | 'unknown-card'
  | 'not-in-play'
  | 'ace-rank'
  | 'bad-rank'
  | 'continued-rank'
  | 'discarded-rank';

export type MoveResult =
  { ok: true; match: Match } | { ok: false; reason: Rejection };

const maxPlay = 5;

export function rejectionMessage(reason: Rejection): string {
  switch (reason) {
    case 'finished':
      return 'This hand is over.';
    case 'not-your-turn':
      return 'Wait for your turn.';
    case 'not-answering':
      return 'There is no play to challenge.';
    case 'empty-selection':
      return 'Choose at least one card.';
    case 'too-many-cards':
      return 'You can play at most 5 cards.';
    case 'duplicate-card':
      return 'Each card can be played once.';
    case 'unknown-card':
      return 'Those cards are not in your hand.';
    case 'not-in-play':
      return 'Choose one of the cards just played.';
    case 'ace-rank':
      return 'Aces cannot be announced.';
    case 'bad-rank':
      return 'Choose a rank from 2 to king.';
    case 'continued-rank':
      return 'Play on top continues as the same rank.';
    case 'discarded-rank':
      return 'That rank is already discarded.';
  }
}

export function createMatch(input: {
  players: readonly Seat[];
  leaderId: string;
  shuffle?: (cards: readonly Card[]) => Card[];
}): Match {
  if (input.players.length < 2 || input.players.length > 6) {
    throw new Error('Bluff needs 2 to 6 players.');
  }

  const seated = [...input.players].sort(
    (left, right) => left.seat - right.seat,
  );
  const leaderIndex = seated.findIndex(
    (player) => player.id === input.leaderId,
  );

  if (leaderIndex < 0) {
    throw new Error('The leader is not seated.');
  }

  const order = [...seated.slice(leaderIndex), ...seated.slice(0, leaderIndex)];
  const deck = (input.shuffle ?? shuffleCards)(createDeck());
  const hands = order.map(() => [] as Card[]);

  deck.forEach((card, index) => {
    hands[index % order.length]?.push(card);
  });

  const dealt = order.map((player, index) => ({
    ...player,
    hand: hands[index] ?? [],
  }));
  const discarded: Card[] = [];
  const players = dealt.map((player) => {
    const sets = discardSets(player.hand);
    discarded.push(...sets.discarded);

    return { ...player, hand: sets.hand };
  });
  const leader = players[0];
  const empty = players.find((player) => player.hand.length === 0);

  if (!leader) {
    throw new Error('The leader is not seated.');
  }

  return {
    players,
    currentPlayerId: leader.id,
    pile: [],
    phase: empty ? { kind: 'finished', winnerId: empty.id } : { kind: 'lead' },
    suggestedRank: leadRank(discarded),
    lastReveal: null,
    discarded,
  };
}

export function play(
  match: Match,
  playerId: string,
  cardIds: readonly string[],
  rank: string,
): MoveResult {
  if (match.phase.kind === 'finished') {
    return { ok: false, reason: 'finished' };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  if (rank === 'A') {
    return { ok: false, reason: 'ace-rank' };
  }

  if (!isClaimRank(rank)) {
    return { ok: false, reason: 'bad-rank' };
  }

  if (match.phase.kind === 'answer' && rank !== match.phase.play.rank) {
    return { ok: false, reason: 'continued-rank' };
  }

  if (
    match.phase.kind === 'lead' &&
    match.discarded.some((card) => card.rank === rank)
  ) {
    return { ok: false, reason: 'discarded-rank' };
  }

  if (cardIds.length === 0) {
    return { ok: false, reason: 'empty-selection' };
  }

  if (cardIds.length > maxPlay) {
    return { ok: false, reason: 'too-many-cards' };
  }

  const taken = takeCards(handOf(match, playerId), cardIds);

  if (taken === 'duplicate') {
    return { ok: false, reason: 'duplicate-card' };
  }

  if (taken === 'missing') {
    return { ok: false, reason: 'unknown-card' };
  }

  const players = replaceHand(match.players, playerId, taken.hand);
  const pile = [...match.pile, ...taken.cards];

  if (
    match.phase.kind === 'answer' &&
    handOf(match, match.phase.play.playerId).length === 0
  ) {
    return {
      ok: true,
      match: {
        ...match,
        players,
        pile,
        phase: { kind: 'finished', winnerId: match.phase.play.playerId },
        lastReveal: null,
        suggestedRank: rank,
      },
    };
  }

  const next = nextPlayer(players, playerId);

  return {
    ok: true,
    match: {
      ...match,
      players,
      pile,
      phase: {
        kind: 'answer',
        play: { playerId, rank, cards: taken.cards },
      },
      currentPlayerId: next.id,
      suggestedRank: rank,
      lastReveal: null,
    },
  };
}

export function callBluff(
  match: Match,
  playerId: string,
  cardId: string,
): MoveResult {
  if (match.phase.kind === 'finished') {
    return { ok: false, reason: 'finished' };
  }

  if (match.phase.kind !== 'answer') {
    return { ok: false, reason: 'not-answering' };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  const chosen = match.phase.play.cards.find((card) => card.id === cardId);

  if (!chosen) {
    return { ok: false, reason: 'not-in-play' };
  }

  const previousId = match.phase.play.playerId;
  const matched = chosen.rank === match.phase.play.rank;
  const takerId = matched ? playerId : previousId;
  const previousWasEmpty = handOf(match, previousId).length === 0;
  const received = receiveCards(match.players, takerId, match.pile);
  const discarded = [...match.discarded, ...received.discarded];
  const takerHand =
    received.players.find((player) => player.id === takerId)?.hand ?? [];
  const reveal: Reveal = {
    card: chosen,
    matched,
    takerId,
    callerId: playerId,
    previousPlayerId: previousId,
  };

  if (matched && previousWasEmpty) {
    return {
      ok: true,
      match: {
        ...match,
        players: received.players,
        pile: [],
        phase: { kind: 'finished', winnerId: previousId },
        lastReveal: reveal,
        suggestedRank: leadRank(discarded),
        discarded,
      },
    };
  }

  if (takerHand.length === 0) {
    return {
      ok: true,
      match: {
        ...match,
        players: received.players,
        pile: [],
        phase: { kind: 'finished', winnerId: takerId },
        lastReveal: reveal,
        suggestedRank: leadRank(discarded),
        discarded,
      },
    };
  }

  const leaderId = matched
    ? nextPlayer(received.players, playerId).id
    : playerId;

  return {
    ok: true,
    match: {
      ...match,
      players: received.players,
      pile: [],
      phase: { kind: 'lead' },
      currentPlayerId: leaderId,
      lastReveal: reveal,
      suggestedRank: leadRank(discarded),
      discarded,
    },
  };
}

export function shuffleCards(cards: readonly Card[]): Card[] {
  const next = [...cards];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    const current = next[index];
    const swap = next[swapIndex];

    if (current && swap) {
      next[index] = swap;
      next[swapIndex] = current;
    }
  }

  return next;
}

function takeCards(
  hand: readonly Card[],
  cardIds: readonly string[],
): { hand: Card[]; cards: Card[] } | 'duplicate' | 'missing' {
  if (new Set(cardIds).size !== cardIds.length) {
    return 'duplicate';
  }

  const byId = new Map(hand.map((card) => [card.id, card]));
  const cards: Card[] = [];

  for (const id of cardIds) {
    const card = byId.get(id);

    if (!card) {
      return 'missing';
    }

    cards.push(card);
  }

  const selected = new Set(cardIds);

  return {
    hand: hand.filter((card) => !selected.has(card.id)),
    cards,
  };
}

function handOf(match: Match, playerId: string): Card[] {
  return match.players.find((player) => player.id === playerId)?.hand ?? [];
}

export type BotAction =
  | { action: 'play'; cardIds: string[]; rank: string }
  | { action: 'bluff'; cardId: string };

export function legalFallback(
  match: Match,
  playerId: string,
): BotAction | null {
  if (match.phase.kind === 'finished' || playerId !== match.currentPlayerId) {
    return null;
  }

  const hand = handOf(match, playerId);

  if (match.phase.kind === 'answer') {
    const card = hand[0];

    if (card) {
      return {
        action: 'play',
        cardIds: [card.id],
        rank: match.phase.play.rank,
      };
    }

    const claim = match.phase.play.cards[0];

    return claim ? { action: 'bluff', cardId: claim.id } : null;
  }

  const honest = hand.find((card) => isClaimRank(card.rank));
  const card = honest ?? hand[0];

  if (!card) {
    return null;
  }

  return {
    action: 'play',
    cardIds: [card.id],
    rank: isClaimRank(card.rank) ? card.rank : match.suggestedRank,
  };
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

function receiveCards(
  players: readonly Player[],
  playerId: string,
  cards: readonly Card[],
): { players: Player[]; discarded: Card[] } {
  let discarded: Card[] = [];
  const next = players.map((player) => {
    if (player.id !== playerId) {
      return player;
    }

    const sets = discardSets([...player.hand, ...cards]);
    discarded = sets.discarded;

    return { ...player, hand: sets.hand };
  });

  return { players: next, discarded };
}

function leadRank(discarded: readonly Card[]): ClaimRank {
  const gone = new Set(discarded.map((card) => card.rank));

  for (const rank of claimRanks) {
    if (!gone.has(rank)) {
      return rank;
    }
  }

  return '2';
}

function discardSets(hand: readonly Card[]): {
  hand: Card[];
  discarded: Card[];
} {
  const discarded: Card[] = [];
  const drop = new Set<string>();

  for (const rank of claimRanks) {
    const set = suits.flatMap((suit) => {
      const found = hand.find(
        (card) => card.rank === rank && card.suit === suit,
      );

      return found ? [found] : [];
    });

    if (set.length !== suits.length) {
      continue;
    }

    discarded.push(...set);

    for (const card of set) {
      drop.add(card.id);
    }
  }

  return {
    hand: hand.filter((card) => !drop.has(card.id)),
    discarded,
  };
}

function nextPlayer(players: readonly Player[], playerId: string): Player {
  const index = players.findIndex((player) => player.id === playerId);
  const next = players[(index + 1) % players.length];

  if (!next) {
    throw new Error('The table has no next player.');
  }

  return next;
}
