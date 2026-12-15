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

export type BooksSeat = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
  books: Rank[];
};

export type BooksAsk =
  | { step: 'count'; targetId: string; rank: Rank }
  | { step: 'suits'; targetId: string; rank: Rank; count: number };

export type BooksLast =
  | {
      kind: 'miss';
      askerId: string;
      targetId: string;
      rank: Rank;
      step: 'any' | 'count' | 'suits';
      drew: boolean;
    }
  | {
      kind: 'hit';
      askerId: string;
      targetId: string;
      rank: Rank;
      cards: FaceCard[];
    };

export type BooksTable = {
  you: { id: string; hand: FaceCard[]; books: Rank[] };
  players: BooksSeat[];
  stockCount: number;
  currentPlayerId: string;
  phase: 'play' | 'finished';
  ask: BooksAsk | null;
  last: BooksLast | null;
  canAsk: boolean;
  canGuess: boolean;
  canName: boolean;
  winnerId: string | null;
};

const rankWords: Record<Rank, readonly [string, string]> = {
  A: ['ace', 'aces'],
  '2': ['two', 'twos'],
  '3': ['three', 'threes'],
  '4': ['four', 'fours'],
  '5': ['five', 'fives'],
  '6': ['six', 'sixes'],
  '7': ['seven', 'sevens'],
  '8': ['eight', 'eights'],
  '9': ['nine', 'nines'],
  '10': ['ten', 'tens'],
  J: ['jack', 'jacks'],
  Q: ['queen', 'queens'],
  K: ['king', 'kings'],
};

export const suitLabels: Record<Suit, string> = {
  clubs: 'Clubs',
  diamonds: 'Diamonds',
  hearts: 'Hearts',
  spades: 'Spades',
};

export function countChoices(held: number): number[] {
  const max = Math.min(3, Math.max(0, 4 - held));

  return Array.from({ length: max }, (_, index) => index + 1);
}

export function heldSuits(
  hand: readonly FaceCard[],
  rank: Rank,
): ReadonlySet<Suit> {
  return new Set(
    hand.filter((card) => card.rank === rank).map((card) => card.suit),
  );
}

export function rankName(rank: Rank, count = 2): string {
  const words = rankWords[rank];

  return count === 1 ? words[0] : words[1];
}

export function booksLabel(books: readonly Rank[]): string {
  if (books.length === 0) {
    return '0 books';
  }

  const laid = books.join(', ');

  return books.length === 1 ? `1 book: ${laid}` : `${books.length} books: ${laid}`;
}

export function readBooksTable(value: unknown): BooksTable | null {
  if (!isRecord(value) || !isRecord(value.you) || !Array.isArray(value.you.hand)) {
    return null;
  }

  if (!value.you.hand.every(isCard) || typeof value.you.id !== 'string') {
    return null;
  }

  if (!Array.isArray(value.you.books) || !value.you.books.every(isRank)) {
    return null;
  }

  const ask = readAsk(value.ask);
  const last = readLast(value.last);

  if (
    !Array.isArray(value.players) ||
    !value.players.every(isSeat) ||
    typeof value.stockCount !== 'number' ||
    typeof value.currentPlayerId !== 'string' ||
    (value.phase !== 'play' && value.phase !== 'finished') ||
    ask === undefined ||
    last === undefined ||
    typeof value.canAsk !== 'boolean' ||
    typeof value.canGuess !== 'boolean' ||
    typeof value.canName !== 'boolean' ||
    !isId(value.winnerId)
  ) {
    return null;
  }

  return {
    you: { id: value.you.id, hand: value.you.hand, books: value.you.books },
    players: value.players,
    stockCount: value.stockCount,
    currentPlayerId: value.currentPlayerId,
    phase: value.phase,
    ask,
    last,
    canAsk: value.canAsk,
    canGuess: value.canGuess,
    canName: value.canName,
    winnerId: value.winnerId,
  };
}

function readAsk(value: unknown): BooksAsk | null | undefined {
  if (value === null) {
    return null;
  }

  if (!isRecord(value) || typeof value.targetId !== 'string' || !isRank(value.rank)) {
    return undefined;
  }

  if (value.step === 'count') {
    return { step: 'count', targetId: value.targetId, rank: value.rank };
  }

  if (
    value.step === 'suits' &&
    (value.count === 1 || value.count === 2 || value.count === 3)
  ) {
    return {
      step: 'suits',
      targetId: value.targetId,
      rank: value.rank,
      count: value.count,
    };
  }

  return undefined;
}

function readLast(value: unknown): BooksLast | null | undefined {
  if (value === null) {
    return null;
  }

  if (
    !isRecord(value) ||
    typeof value.askerId !== 'string' ||
    typeof value.targetId !== 'string' ||
    !isRank(value.rank)
  ) {
    return undefined;
  }

  if (value.kind === 'miss') {
    if (
      (value.step !== 'any' && value.step !== 'count' && value.step !== 'suits') ||
      typeof value.drew !== 'boolean'
    ) {
      return undefined;
    }

    return {
      kind: 'miss',
      askerId: value.askerId,
      targetId: value.targetId,
      rank: value.rank,
      step: value.step,
      drew: value.drew,
    };
  }

  if (value.kind === 'hit' && Array.isArray(value.cards) && value.cards.every(isCard)) {
    return {
      kind: 'hit',
      askerId: value.askerId,
      targetId: value.targetId,
      rank: value.rank,
      cards: value.cards,
    };
  }

  return undefined;
}

function isSeat(value: unknown): value is BooksSeat {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.seat === 'number' &&
    typeof value.cardCount === 'number' &&
    Array.isArray(value.books) &&
    value.books.every(isRank)
  );
}

function isCard(value: unknown): value is FaceCard {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    isSuit(value.suit) &&
    isRank(value.rank)
  );
}

function isRank(value: unknown): value is Rank {
  return typeof value === 'string' && (ranks as readonly string[]).includes(value);
}

function isSuit(value: unknown): value is Suit {
  return typeof value === 'string' && (suits as readonly string[]).includes(value);
}

function isId(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
