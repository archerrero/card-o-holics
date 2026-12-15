import {
  createDeck,
  winningPlayIndex,
  type Card,
  type Suit,
} from '../cards/deck.js';

export type Seat = {
  id: string;
  nickname: string;
  seat: number;
};

export type Player = Seat & {
  hand: Card[];
  score: number;
  taken: Card[];
};

export type TrickPlay = {
  playerId: string;
  card: Card;
};

export type PassDirection = 'left' | 'right' | 'across' | 'hold';

export type HandPoints = {
  playerId: string;
  points: number;
};

export type Phase =
  | {
      kind: 'pass';
      direction: Exclude<PassDirection, 'hold'>;
      sent: Record<string, Card[]>;
    }
  | {
      kind: 'play';
      trick: TrickPlay[];
      heartsBroken: boolean;
      trickIndex: number;
    }
  | { kind: 'finished'; winnerId: string };

export type Match = {
  players: Player[];
  handNumber: number;
  passDirection: PassDirection;
  currentPlayerId: string;
  phase: Phase;
  lastHand: HandPoints[] | null;
  shotBy: string | null;
  shuffle: (cards: readonly Card[]) => Card[];
};

export type Rejection =
  | 'finished'
  | 'not-your-turn'
  | 'not-passing'
  | 'not-playing'
  | 'already-passed'
  | 'pass-count'
  | 'unknown-card'
  | 'duplicate-card'
  | 'follow-suit'
  | 'hearts-lead'
  | 'first-trick'
  | 'lead-deuce';

export type MoveResult =
  | { ok: true; match: Match }
  | { ok: false; reason: Rejection };

export const heartsTarget = 100;

const passCycle = ['left', 'right', 'across', 'hold'] as const;

export function rejectionMessage(reason: Rejection): string {
  switch (reason) {
    case 'finished':
      return 'This game is over.';
    case 'not-your-turn':
      return 'Wait for your turn.';
    case 'not-passing':
      return 'The pass is already done.';
    case 'not-playing':
      return 'Pass your cards before the tricks start.';
    case 'already-passed':
      return 'You already passed.';
    case 'pass-count':
      return 'Choose 3 cards to pass.';
    case 'unknown-card':
      return 'That card is not in your hand.';
    case 'duplicate-card':
      return 'Each card can be passed once.';
    case 'follow-suit':
      return 'Follow suit when you can.';
    case 'hearts-lead':
      return 'Hearts are not broken yet.';
    case 'first-trick':
      return 'The first trick cannot take points.';
    case 'lead-deuce':
      return 'The two of clubs leads.';
  }
}

export function createMatch(input: {
  players: readonly Seat[];
  shuffle?: (cards: readonly Card[]) => Card[];
  hands?: readonly (readonly Card[])[];
  leaderId?: string;
  trickIndex?: number;
  heartsBroken?: boolean;
}): Match {
  if (input.players.length !== 4) {
    throw new Error('Hearts needs 4 players.');
  }

  const shuffle = input.shuffle ?? ((cards: readonly Card[]) => [...cards]);
  const players = input.players
    .map((player, index) => ({
      ...player,
      hand: [...(input.hands?.[index] ?? [])],
      score: 0,
      taken: [] as Card[],
    }))
    .sort((left, right) => left.seat - right.seat);

  if (input.hands) {
    return opened(players, input, shuffle);
  }

  return beginHand(players, 1, null, null, shuffle);
}

export function passCards(
  match: Match,
  playerId: string,
  cardIds: readonly string[],
): MoveResult {
  if (match.phase.kind === 'finished') {
    return { ok: false, reason: 'finished' };
  }

  if (match.phase.kind !== 'pass') {
    return { ok: false, reason: 'not-passing' };
  }

  if (playerId in match.phase.sent) {
    return { ok: false, reason: 'already-passed' };
  }

  if (cardIds.length !== 3) {
    return { ok: false, reason: 'pass-count' };
  }

  const taken = takeCards(handOf(match, playerId), cardIds);

  if (taken === 'duplicate') {
    return { ok: false, reason: 'duplicate-card' };
  }

  if (taken === 'missing') {
    return { ok: false, reason: 'unknown-card' };
  }

  const players = replaceHand(match.players, playerId, taken.hand);
  const sent = { ...match.phase.sent, [playerId]: taken.cards };
  const direction = match.phase.direction;

  if (!players.every((player) => player.id in sent)) {
    return {
      ok: true,
      match: {
        ...match,
        players,
        phase: { kind: 'pass', direction, sent },
      },
    };
  }

  const delivered = deliver(players, sent, direction);

  return {
    ok: true,
    match: startPlay(match, delivered, false, 0),
  };
}

export function playCard(
  match: Match,
  playerId: string,
  cardId: string,
): MoveResult {
  if (match.phase.kind === 'finished') {
    return { ok: false, reason: 'finished' };
  }

  if (match.phase.kind !== 'play') {
    return { ok: false, reason: 'not-playing' };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  const hand = handOf(match, playerId);
  const card = hand.find((item) => item.id === cardId);

  if (!card) {
    return { ok: false, reason: 'unknown-card' };
  }

  const lead = match.phase.trick[0]?.card.suit ?? null;
  const rejected = illegalPlay(hand, card, lead, match.phase);

  if (rejected) {
    return { ok: false, reason: rejected };
  }

  const players = replaceHand(
    match.players,
    playerId,
    hand.filter((item) => item.id !== card.id),
  );
  const trick = [...match.phase.trick, { playerId, card }];

  if (trick.length < players.length) {
    return {
      ok: true,
      match: {
        ...match,
        players,
        currentPlayerId: nextPlayer(players, playerId).id,
        phase: { ...match.phase, trick },
      },
    };
  }

  return { ok: true, match: finishTrick(match, players, trick) };
}

export function settlePoints(
  taken: readonly { playerId: string; cards: readonly Card[] }[],
): { points: HandPoints[]; shotBy: string | null } {
  const raw = taken.map((pile) => ({
    playerId: pile.playerId,
    points: pointValue(pile.cards),
  }));
  const shooter = raw.find((pile) => pile.points === 26);

  if (!shooter) {
    return { points: raw, shotBy: null };
  }

  return {
    shotBy: shooter.playerId,
    points: raw.map((pile) => ({
      playerId: pile.playerId,
      points: pile.playerId === shooter.playerId ? 0 : 26,
    })),
  };
}

function opened(
  players: Player[],
  input: {
    leaderId?: string;
    trickIndex?: number;
    heartsBroken?: boolean;
  },
  shuffle: (cards: readonly Card[]) => Card[],
): Match {
  const trickIndex = input.trickIndex ?? 0;
  const base: Match = {
    players,
    handNumber: 1,
    passDirection: 'hold',
    currentPlayerId: players[0]?.id ?? '',
    phase: { kind: 'play', trick: [], heartsBroken: false, trickIndex: 0 },
    lastHand: null,
    shotBy: null,
    shuffle,
  };

  if (trickIndex === 0) {
    return startPlay(base, players, input.heartsBroken ?? false, 0);
  }

  const leader =
    players.find((player) => player.id === input.leaderId) ?? players[0];

  if (!leader) {
    throw new Error('Hearts needs 4 players.');
  }

  return {
    ...base,
    players,
    currentPlayerId: leader.id,
    phase: {
      kind: 'play',
      trick: [],
      heartsBroken: input.heartsBroken ?? false,
      trickIndex,
    },
  };
}

function beginHand(
  players: Player[],
  handNumber: number,
  lastHand: HandPoints[] | null,
  shotBy: string | null,
  shuffle: (cards: readonly Card[]) => Card[],
): Match {
  const dealt = deal(players, shuffle);
  const direction = passCycle[(handNumber - 1) % passCycle.length] ?? 'left';
  const match: Match = {
    players: dealt,
    handNumber,
    passDirection: direction,
    currentPlayerId: '',
    phase:
      direction === 'hold'
        ? { kind: 'play', trick: [], heartsBroken: false, trickIndex: 0 }
        : { kind: 'pass', direction, sent: {} },
    lastHand,
    shotBy,
    shuffle,
  };

  if (direction !== 'hold') {
    return match;
  }

  return startPlay(match, dealt, false, 0);
}

function startPlay(
  match: Match,
  players: Player[],
  heartsBroken: boolean,
  trickIndex: number,
): Match {
  return {
    ...match,
    players,
    currentPlayerId: deuceHolder(players).id,
    phase: { kind: 'play', trick: [], heartsBroken, trickIndex },
  };
}

function finishTrick(
  match: Match,
  players: Player[],
  trick: TrickPlay[],
): Match {
  const winner = trick[winningPlayIndex(trick, null)];

  if (!winner || match.phase.kind !== 'play') {
    throw new Error('The trick has no winner.');
  }

  const cards = trick.map((play) => play.card);
  const heartsBroken =
    match.phase.heartsBroken || cards.some((card) => card.suit === 'hearts');
  const nextPlayers = players.map((player) =>
    player.id === winner.playerId
      ? { ...player, taken: [...player.taken, ...cards] }
      : player,
  );

  if (nextPlayers.every((player) => player.hand.length === 0)) {
    return award(match, nextPlayers);
  }

  return {
    ...match,
    players: nextPlayers,
    currentPlayerId: winner.playerId,
    phase: {
      kind: 'play',
      trick: [],
      heartsBroken,
      trickIndex: match.phase.trickIndex + 1,
    },
  };
}

function award(match: Match, players: Player[]): Match {
  const settled = settlePoints(
    players.map((player) => ({ playerId: player.id, cards: player.taken })),
  );
  const scored = players.map((player) => ({
    ...player,
    score:
      player.score +
      (settled.points.find((pile) => pile.playerId === player.id)?.points ??
        0),
    taken: [],
  }));
  const winnerId = winnerOf(scored);

  if (winnerId) {
    return {
      ...match,
      players: scored,
      currentPlayerId: winnerId,
      phase: { kind: 'finished', winnerId },
      lastHand: settled.points,
      shotBy: settled.shotBy,
    };
  }

  return beginHand(
    scored,
    match.handNumber + 1,
    settled.points,
    settled.shotBy,
    match.shuffle,
  );
}

function winnerOf(players: readonly Player[]): string | null {
  if (!players.some((player) => player.score >= heartsTarget)) {
    return null;
  }

  const lowest = Math.min(...players.map((player) => player.score));
  const tied = players
    .filter((player) => player.score === lowest)
    .sort((left, right) => left.seat - right.seat);

  return tied[0]?.id ?? null;
}

function illegalPlay(
  hand: readonly Card[],
  card: Card,
  lead: Suit | null,
  phase: Extract<Phase, { kind: 'play' }>,
): Rejection | null {
  if (lead === null && phase.trickIndex === 0 && card.id !== 'clubs-2') {
    return 'lead-deuce';
  }

  if (lead !== null && !followsSuit(hand, lead, card)) {
    return 'follow-suit';
  }

  if (
    lead === null &&
    phase.trickIndex > 0 &&
    !phase.heartsBroken &&
    card.suit === 'hearts' &&
    hand.some((other) => other.suit !== 'hearts')
  ) {
    return 'hearts-lead';
  }

  if (
    phase.trickIndex === 0 &&
    isPointCard(card) &&
    hand.some((other) => other.id !== card.id && !isPointCard(other))
  ) {
    return 'first-trick';
  }

  return null;
}

function followsSuit(hand: readonly Card[], lead: Suit, card: Card): boolean {
  if (card.suit === lead) {
    return true;
  }

  return !hand.some((other) => other.suit === lead);
}

function isPointCard(card: Card): boolean {
  return card.suit === 'hearts' || (card.suit === 'spades' && card.rank === 'Q');
}

function pointValue(cards: readonly Card[]): number {
  return cards.reduce((total, card) => {
    if (card.suit === 'hearts') {
      return total + 1;
    }

    if (card.suit === 'spades' && card.rank === 'Q') {
      return total + 13;
    }

    return total;
  }, 0);
}

function deal(
  players: readonly Player[],
  shuffle: (cards: readonly Card[]) => Card[],
): Player[] {
  const deck = shuffle(createDeck());
  const hands = players.map(() => [] as Card[]);

  deck.forEach((card, index) => {
    hands[index % players.length]?.push(card);
  });

  return players.map((player, index) => ({
    ...player,
    hand: hands[index] ?? [],
    taken: [],
  }));
}

function deliver(
  players: readonly Player[],
  sent: Record<string, Card[]>,
  direction: Exclude<PassDirection, 'hold'>,
): Player[] {
  const incoming = new Map<string, Card[]>();

  for (const player of players) {
    const target = passTarget(players, player.id, direction);
    const pile = incoming.get(target) ?? [];
    incoming.set(target, [...pile, ...(sent[player.id] ?? [])]);
  }

  return players.map((player) => ({
    ...player,
    hand: [...player.hand, ...(incoming.get(player.id) ?? [])],
  }));
}

function passTarget(
  players: readonly Player[],
  playerId: string,
  direction: Exclude<PassDirection, 'hold'>,
): string {
  const index = players.findIndex((player) => player.id === playerId);
  const step = direction === 'left' ? 1 : direction === 'right' ? players.length - 1 : 2;
  const target = players[(index + step) % players.length];

  if (!target) {
    throw new Error('The pass has no seat.');
  }

  return target.id;
}

function deuceHolder(players: readonly Player[]): Player {
  const holder = players.find((player) =>
    player.hand.some((card) => card.id === 'clubs-2'),
  );

  if (!holder) {
    throw new Error('The two of clubs was not dealt.');
  }

  return holder;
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

function nextPlayer(players: readonly Player[], playerId: string): Player {
  const index = players.findIndex((player) => player.id === playerId);
  const next = players[(index + 1) % players.length];

  if (!next) {
    throw new Error('The table has no next player.');
  }

  return next;
}
