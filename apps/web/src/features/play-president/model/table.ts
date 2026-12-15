const suits = ['clubs', 'diamonds', 'hearts', 'spades'] as const;
const ranks = [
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

export type FaceCard = {
  id: string;
  suit: (typeof suits)[number];
  rank: (typeof ranks)[number];
};

type Rank = FaceCard['rank'];

export type PresidentSeat = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
  passed: boolean;
};

export type PresidentTable = {
  you: { id: string; hand: FaceCard[] };
  players: PresidentSeat[];
  phase: 'lead' | 'answer' | 'finished';
  currentPlayerId: string;
  pile: FaceCard[];
  pileRank: Rank | null;
  pileCount: number;
  canPlay: boolean;
  canPass: boolean;
  winnerId: string | null;
};

const playOrder: readonly Rank[] = [
  '2',
  'A',
  'K',
  'Q',
  'J',
  '10',
  '9',
  '8',
  '7',
  '6',
  '5',
  '4',
  '3',
];

export function sortHand(hand: readonly FaceCard[]): FaceCard[] {
  return hand.toSorted(
    (left, right) => playOrder.indexOf(left.rank) - playOrder.indexOf(right.rank),
  );
}

export function readPresidentTable(value: unknown): PresidentTable | null {
  if (!isRecord(value) || !isRecord(value.you) || !Array.isArray(value.you.hand)) {
    return null;
  }

  if (
    typeof value.you.id !== 'string' ||
    !value.you.hand.every(isCard) ||
    !Array.isArray(value.players) ||
    !value.players.every(isSeat) ||
    (value.phase !== 'lead' &&
      value.phase !== 'answer' &&
      value.phase !== 'finished') ||
    typeof value.currentPlayerId !== 'string' ||
    !Array.isArray(value.pile) ||
    !value.pile.every(isCard) ||
    !isRank(value.pileRank) ||
    typeof value.pileCount !== 'number' ||
    typeof value.canPlay !== 'boolean' ||
    typeof value.canPass !== 'boolean' ||
    !isId(value.winnerId)
  ) {
    return null;
  }

  return {
    you: { id: value.you.id, hand: value.you.hand },
    players: value.players,
    phase: value.phase,
    currentPlayerId: value.currentPlayerId,
    pile: value.pile,
    pileRank: value.pileRank,
    pileCount: value.pileCount,
    canPlay: value.canPlay,
    canPass: value.canPass,
    winnerId: value.winnerId,
  };
}

function isSeat(value: unknown): value is PresidentSeat {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.seat === 'number' &&
    typeof value.cardCount === 'number' &&
    typeof value.passed === 'boolean'
  );
}

function isRank(value: unknown): value is Rank | null {
  return (
    value === null ||
    (typeof value === 'string' && (ranks as readonly string[]).includes(value))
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
