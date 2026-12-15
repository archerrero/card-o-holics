export const suits = ['clubs', 'diamonds', 'hearts', 'spades'] as const;

export type Suit = (typeof suits)[number];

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

export type Rank = (typeof ranks)[number];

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

export type Card = {
  id: string;
  suit: Suit;
  rank: Rank;
};

export function createDeck(): Card[] {
  const deck: Card[] = [];

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }

  return deck;
}

export function isClaimRank(value: string): value is ClaimRank {
  return (claimRanks as readonly string[]).includes(value);
}
