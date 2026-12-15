export const suits = ['clubs', 'diamonds', 'hearts', 'spades'] as const;
export const ranks = [
  'A',
  '2',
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
] as const;

export type Suit = (typeof suits)[number];
export type Rank = (typeof ranks)[number];

export type FaceCard = {
  id: string;
  suit: Suit;
  rank: Rank;
};

export type HeartsSeat = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
  score: number;
  passed: boolean;
};

export type HeartsTrickCard = {
  playerId: string;
  card: FaceCard;
};

export type HeartsTable = {
  you: { id: string; hand: FaceCard[]; score: number };
  players: HeartsSeat[];
  handNumber: number;
  phase: 'pass' | 'play' | 'finished';
  passDirection: 'left' | 'right' | 'across' | 'hold';
  currentPlayerId: string;
  trick: HeartsTrickCard[];
  heartsBroken: boolean;
  canAct: boolean;
  winnerId: string | null;
  lastHand: { playerId: string; points: number }[] | null;
  shotBy: string | null;
  target: number;
};

const suitOrder: readonly Suit[] = ['clubs', 'diamonds', 'spades', 'hearts'];

export function sortHand(hand: readonly FaceCard[]): FaceCard[] {
  return hand.toSorted((left, right) => {
    const bySuit = suitOrder.indexOf(left.suit) - suitOrder.indexOf(right.suit);

    if (bySuit !== 0) {
      return bySuit;
    }

    return ranks.indexOf(left.rank) - ranks.indexOf(right.rank);
  });
}

export function readHeartsTable(value: unknown): HeartsTable | null {
  if (!isRecord(value) || !isRecord(value.you) || !Array.isArray(value.you.hand)) {
    return null;
  }

  if (!value.you.hand.every(isCard) || typeof value.you.id !== 'string') {
    return null;
  }

  if (
    typeof value.you.score !== 'number' ||
    !Array.isArray(value.players) ||
    !value.players.every(isSeat) ||
    typeof value.handNumber !== 'number' ||
    (value.phase !== 'pass' && value.phase !== 'play' && value.phase !== 'finished') ||
    (value.passDirection !== 'left' &&
      value.passDirection !== 'right' &&
      value.passDirection !== 'across' &&
      value.passDirection !== 'hold') ||
    typeof value.currentPlayerId !== 'string' ||
    !Array.isArray(value.trick) ||
    !value.trick.every(isTrickCard) ||
    typeof value.heartsBroken !== 'boolean' ||
    typeof value.canAct !== 'boolean' ||
    !isId(value.winnerId) ||
    !isPoints(value.lastHand) ||
    !isId(value.shotBy) ||
    typeof value.target !== 'number'
  ) {
    return null;
  }

  return {
    you: { id: value.you.id, hand: value.you.hand, score: value.you.score },
    players: value.players,
    handNumber: value.handNumber,
    phase: value.phase,
    passDirection: value.passDirection,
    currentPlayerId: value.currentPlayerId,
    trick: value.trick,
    heartsBroken: value.heartsBroken,
    canAct: value.canAct,
    winnerId: value.winnerId,
    lastHand: value.lastHand,
    shotBy: value.shotBy,
    target: value.target,
  };
}

function isSeat(value: unknown): value is HeartsSeat {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.seat === 'number' &&
    typeof value.cardCount === 'number' &&
    typeof value.score === 'number' &&
    typeof value.passed === 'boolean'
  );
}

function isTrickCard(value: unknown): value is HeartsTrickCard {
  return (
    isRecord(value) &&
    typeof value.playerId === 'string' &&
    isCard(value.card)
  );
}

function isPoints(
  value: unknown,
): value is { playerId: string; points: number }[] | null {
  return (
    value === null ||
    (Array.isArray(value) &&
      value.every(
        (item) =>
          isRecord(item) &&
          typeof item.playerId === 'string' &&
          typeof item.points === 'number',
      ))
  );
}

function isCard(value: unknown): value is FaceCard {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.suit === 'string' &&
    (suits as readonly string[]).includes(value.suit) &&
    typeof value.rank === 'string' &&
    (ranks as readonly string[]).includes(value.rank)
  );
}

function isId(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
