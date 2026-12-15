export const claimRanks = [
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

export type ClaimRank = (typeof claimRanks)[number];

export type Rank = 'A' | ClaimRank;

export type Suit = 'clubs' | 'diamonds' | 'hearts' | 'spades';

export type PlayingCard = {
  id: string;
  suit: Suit;
  rank: Rank;
};

export type SeatView = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
};

export type PileCard = {
  id: string;
  card: PlayingCard | null;
};

export type ClaimView = {
  playerId: string;
  rank: ClaimRank;
  count: number;
  cards: PileCard[];
};

export type RevealView = {
  card: PlayingCard;
  matched: boolean;
  takerId: string;
  callerId: string;
  previousPlayerId: string;
};

export type BluffTable = {
  you: { id: string; hand: PlayingCard[] };
  players: SeatView[];
  pileCount: number;
  currentPlayerId: string;
  phase: 'lead' | 'answer' | 'finished';
  claim: ClaimView | null;
  suggestedRank: ClaimRank;
  reveal: RevealView | null;
  winnerId: string | null;
  canPlay: boolean;
  canBluff: boolean;
  discarded: PlayingCard[];
  buried: PileCard[];
};

const claimWords: Record<ClaimRank, readonly [string, string]> = {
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

const rankWords: Record<Rank, string> = {
  A: 'ace',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  J: 'jack',
  Q: 'queen',
  K: 'king',
};

export function claimPhrase(count: number, rank: ClaimRank): string {
  const words = claimWords[rank];
  const word = count === 1 ? words[0] : words[1];

  return `${count} ${word}`;
}

export function claimName(rank: ClaimRank): string {
  return claimWords[rank][1];
}

export function cardName(card: PlayingCard): string {
  return `${rankWords[card.rank]} of ${card.suit}`;
}

export function seatName(
  players: readonly SeatView[],
  playerId: string,
): string {
  return (
    players.find((player) => player.id === playerId)?.nickname ?? 'Someone'
  );
}

export function isClaimRank(value: string): value is ClaimRank {
  return (claimRanks as readonly string[]).includes(value);
}

export function claimRanksLeft(
  discarded: readonly PlayingCard[],
): ClaimRank[] {
  const gone = new Set(discarded.map((card) => card.rank));

  return claimRanks.filter((rank) => !gone.has(rank));
}

export function suggestedClaimRank(
  discarded: readonly PlayingCard[],
  from: ClaimRank,
): ClaimRank {
  const open = claimRanksLeft(discarded);

  if (open.includes(from)) {
    return from;
  }

  const start = claimRanks.indexOf(from);

  for (let step = 1; step <= claimRanks.length; step += 1) {
    const rank = claimRanks[(start + step) % claimRanks.length];

    if (rank && open.includes(rank)) {
      return rank;
    }
  }

  return from;
}

const handRanks: readonly Rank[] = [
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
  '2',
  'A',
];

const suitOrder: readonly Suit[] = ['clubs', 'diamonds', 'hearts', 'spades'];

export function sortHand(hand: readonly PlayingCard[]): PlayingCard[] {
  return hand.toSorted((left, right) => {
    const byRank = handRanks.indexOf(left.rank) - handRanks.indexOf(right.rank);

    if (byRank !== 0) {
      return byRank;
    }

    return suitOrder.indexOf(left.suit) - suitOrder.indexOf(right.suit);
  });
}
