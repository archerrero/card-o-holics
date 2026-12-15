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

export type Card = {
  id: string;
  suit: Suit;
  rank: Rank;
};

const trickOrder: readonly Rank[] = [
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
  'A',
];

export function createDeck(): Card[] {
  const deck: Card[] = [];

  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }

  return deck;
}

export function trickValue(rank: Rank): number {
  return trickOrder.indexOf(rank);
}

export function winningPlayIndex(
  trick: readonly { card: Card }[],
  trump: Suit | null,
): number {
  let best = 0;
  const lead = trick[0]?.card.suit;

  if (!lead) {
    return 0;
  }

  for (let index = 1; index < trick.length; index += 1) {
    const card = trick[index]?.card;
    const leader = trick[best]?.card;

    if (card && leader && beats(card, leader, lead, trump)) {
      best = index;
    }
  }

  return best;
}

function beats(card: Card, other: Card, lead: Suit, trump: Suit | null): boolean {
  const cardTrump = trump !== null && card.suit === trump;
  const otherTrump = trump !== null && other.suit === trump;

  if (cardTrump !== otherTrump) {
    return cardTrump;
  }

  if (cardTrump && otherTrump) {
    return trickValue(card.rank) > trickValue(other.rank);
  }

  if (card.suit !== lead) {
    return false;
  }

  if (other.suit !== lead) {
    return true;
  }

  return trickValue(card.rank) > trickValue(other.rank);
}
