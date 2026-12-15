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

export type SpadesSeat = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
  bid: number | null;
  tricks: number;
};

export type SpadesTeam = {
  playerIds: [string, string];
  score: number;
  bags: number;
};

export type SpadesTable = {
  you: { id: string; hand: FaceCard[]; bid: number | null; tricks: number };
  players: SpadesSeat[];
  teams: SpadesTeam[];
  handNumber: number;
  phase: 'bid' | 'play' | 'finished';
  currentPlayerId: string;
  trick: { playerId: string; card: FaceCard }[];
  spadesBroken: boolean;
  canAct: boolean;
  winnerId: string | null;
  lastHand: { playerIds: [string, string]; points: number }[] | null;
  target: number;
};

const suitOrder = ['clubs', 'diamonds', 'spades', 'hearts'] as const;

export function sortHand(hand: readonly FaceCard[]): FaceCard[] {
  return hand.toSorted((left, right) => {
    const bySuit =
      suitOrder.indexOf(left.suit) - suitOrder.indexOf(right.suit);

    if (bySuit !== 0) {
      return bySuit;
    }

    return ranks.indexOf(left.rank) - ranks.indexOf(right.rank);
  });
}

export function readSpadesTable(value: unknown): SpadesTable | null {
  if (!isRecord(value) || !isRecord(value.you) || !Array.isArray(value.you.hand)) {
    return null;
  }

  if (
    typeof value.you.id !== 'string' ||
    !value.you.hand.every(isCard) ||
    !isBid(value.you.bid) ||
    typeof value.you.tricks !== 'number' ||
    !Array.isArray(value.players) ||
    !value.players.every(isSeat) ||
    !Array.isArray(value.teams) ||
    !value.teams.every(isTeam) ||
    typeof value.handNumber !== 'number' ||
    (value.phase !== 'bid' && value.phase !== 'play' && value.phase !== 'finished') ||
    typeof value.currentPlayerId !== 'string' ||
    !Array.isArray(value.trick) ||
    !value.trick.every(isTrick) ||
    typeof value.spadesBroken !== 'boolean' ||
    typeof value.canAct !== 'boolean' ||
    !isId(value.winnerId) ||
    !isLastHand(value.lastHand) ||
    typeof value.target !== 'number'
  ) {
    return null;
  }

  return {
    you: {
      id: value.you.id,
      hand: value.you.hand,
      bid: value.you.bid,
      tricks: value.you.tricks,
    },
    players: value.players,
    teams: value.teams,
    handNumber: value.handNumber,
    phase: value.phase,
    currentPlayerId: value.currentPlayerId,
    trick: value.trick,
    spadesBroken: value.spadesBroken,
    canAct: value.canAct,
    winnerId: value.winnerId,
    lastHand: value.lastHand,
    target: value.target,
  };
}

function isSeat(value: unknown): value is SpadesSeat {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.nickname === 'string' &&
    typeof value.seat === 'number' &&
    typeof value.cardCount === 'number' &&
    isBid(value.bid) &&
    typeof value.tricks === 'number'
  );
}

function isTeam(value: unknown): value is SpadesTeam {
  return (
    isRecord(value) &&
    Array.isArray(value.playerIds) &&
    value.playerIds.length === 2 &&
    typeof value.playerIds[0] === 'string' &&
    typeof value.playerIds[1] === 'string' &&
    typeof value.score === 'number' &&
    typeof value.bags === 'number'
  );
}

function isTrick(value: unknown): value is { playerId: string; card: FaceCard } {
  return isRecord(value) && typeof value.playerId === 'string' && isCard(value.card);
}

function isLastHand(
  value: unknown,
): value is { playerIds: [string, string]; points: number }[] | null {
  return (
    value === null ||
    (Array.isArray(value) &&
      value.every(
        (item) =>
          isRecord(item) &&
          Array.isArray(item.playerIds) &&
          item.playerIds.length === 2 &&
          typeof item.playerIds[0] === 'string' &&
          typeof item.playerIds[1] === 'string' &&
          typeof item.points === 'number',
      ))
  );
}

function isBid(value: unknown): value is number | null {
  return value === null || typeof value === 'number';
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
