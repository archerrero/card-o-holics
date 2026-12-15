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
  bid: number | null;
  tricks: number;
};

export type Team = {
  playerIds: [string, string];
  score: number;
  bags: number;
};

export type TrickPlay = {
  playerId: string;
  card: Card;
};

export type TeamDelta = {
  playerIds: [string, string];
  points: number;
};

export type Phase =
  | { kind: 'bid'; bids: Record<string, number> }
  | { kind: 'play'; trick: TrickPlay[]; spadesBroken: boolean }
  | { kind: 'finished'; winnerId: string };

export type Match = {
  players: Player[];
  teams: [Team, Team];
  handNumber: number;
  currentPlayerId: string;
  phase: Phase;
  lastHand: TeamDelta[] | null;
  shuffle: (cards: readonly Card[]) => Card[];
};

export type Rejection =
  | 'finished'
  | 'not-your-turn'
  | 'not-bidding'
  | 'not-playing'
  | 'bad-bid'
  | 'already-bid'
  | 'follow-suit'
  | 'spades-lead'
  | 'unknown-card';

export type MoveResult =
  | { ok: true; match: Match }
  | { ok: false; reason: Rejection };

export const spadesTarget = 500;

export function rejectionMessage(reason: Rejection): string {
  switch (reason) {
    case 'finished':
      return 'This game is over.';
    case 'not-your-turn':
      return 'Wait for your turn.';
    case 'not-bidding':
      return 'The bids are already in.';
    case 'not-playing':
      return 'Bid before the tricks start.';
    case 'bad-bid':
      return 'Bid nil or a number from 1 to 13.';
    case 'already-bid':
      return 'You already bid.';
    case 'follow-suit':
      return 'Follow suit when you can.';
    case 'spades-lead':
      return 'Spades are not broken yet.';
    case 'unknown-card':
      return 'That card is not in your hand.';
  }
}

export function createMatch(input: {
  players: readonly Seat[];
  leaderId: string;
  shuffle?: (cards: readonly Card[]) => Card[];
  hands?: readonly (readonly Card[])[];
  bids?: readonly number[];
}): Match {
  if (input.players.length !== 4) {
    throw new Error('Spades needs 4 players.');
  }

  const shuffle = input.shuffle ?? ((cards: readonly Card[]) => [...cards]);
  const players = playOrder(
    input.players.map((player, index) => ({
      ...player,
      hand: [...(input.hands?.[index] ?? [])],
      bid: input.bids?.[index] ?? null,
      tricks: 0,
    })),
    input.leaderId,
  );
  const leader = players[0];

  if (!leader) {
    throw new Error('The leader is not seated.');
  }

  const match: Match = {
    players,
    teams: partnerships(players),
    handNumber: 1,
    currentPlayerId: leader.id,
    phase: { kind: 'bid', bids: {} },
    lastHand: null,
    shuffle,
  };

  if (!input.hands) {
    return beginHand(players, partnerships(players), 1, null, leader.id, shuffle);
  }

  if (!input.bids) {
    return match;
  }

  const bids: Record<string, number> = {};

  for (const player of players) {
    if (player.bid !== null) {
      bids[player.id] = player.bid;
    }
  }

  return {
    ...match,
    phase: { kind: 'play', trick: [], spadesBroken: false },
  };
}

export function bid(match: Match, playerId: string, amount: number): MoveResult {
  if (match.phase.kind === 'finished') {
    return { ok: false, reason: 'finished' };
  }

  if (match.phase.kind !== 'bid') {
    return { ok: false, reason: 'not-bidding' };
  }

  if (playerId !== match.currentPlayerId) {
    return { ok: false, reason: 'not-your-turn' };
  }

  if (!Number.isInteger(amount) || amount < 0 || amount > 13) {
    return { ok: false, reason: 'bad-bid' };
  }

  if (Object.hasOwn(match.phase.bids, playerId)) {
    return { ok: false, reason: 'already-bid' };
  }

  const bids = { ...match.phase.bids, [playerId]: amount };
  const players = match.players.map((player) =>
    player.id === playerId ? { ...player, bid: amount } : player,
  );
  const next = players.find((player) => !Object.hasOwn(bids, player.id));

  if (!next) {
    return {
      ok: true,
      match: {
        ...match,
        players,
        currentPlayerId: players[0]?.id ?? playerId,
        phase: { kind: 'play', trick: [], spadesBroken: false },
      },
    };
  }

  return {
    ok: true,
    match: {
      ...match,
      players,
      currentPlayerId: next.id,
      phase: { kind: 'bid', bids },
    },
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

  if (lead !== null && !followsSuit(hand, lead, card)) {
    return { ok: false, reason: 'follow-suit' };
  }

  if (
    lead === null &&
    !match.phase.spadesBroken &&
    card.suit === 'spades' &&
    hand.some((other) => other.suit !== 'spades')
  ) {
    return { ok: false, reason: 'spades-lead' };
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
        phase: {
          kind: 'play',
          trick,
          spadesBroken:
            match.phase.spadesBroken || card.suit === 'spades',
        },
      },
    };
  }

  return { ok: true, match: finishTrick(match, players, trick) };
}

export function settleTeams(
  teams: readonly {
    bids: readonly number[];
    tricks: readonly number[];
    score: number;
    bags: number;
  }[],
): { score: number; bags: number; delta: number }[] {
  return teams.map((team) => {
    let delta = 0;
    let bags = 0;

    team.bids.forEach((bid, index) => {
      const tricks = team.tricks[index] ?? 0;

      if (bid === 0) {
        delta += tricks === 0 ? 100 : -100;
        bags += tricks;
        return;
      }

      if (tricks >= bid) {
        delta += 10 * bid + (tricks - bid);
        bags += tricks - bid;
        return;
      }

      delta -= 10 * bid;
    });

    let nextBags = team.bags + bags;

    while (nextBags >= 10) {
      nextBags -= 10;
      delta -= 100;
    }

    return { score: team.score + delta, bags: nextBags, delta };
  });
}

function beginHand(
  players: Player[],
  teams: [Team, Team],
  handNumber: number,
  lastHand: TeamDelta[] | null,
  leaderId: string,
  shuffle: (cards: readonly Card[]) => Card[],
): Match {
  const dealt = deal(players, shuffle);

  return {
    players: dealt,
    teams,
    handNumber,
    currentPlayerId: leaderId,
    phase: { kind: 'bid', bids: {} },
    lastHand,
    shuffle,
  };
}

function finishTrick(match: Match, players: Player[], trick: TrickPlay[]): Match {
  const winner = trick[winningPlayIndex(trick, 'spades')];

  if (!winner || match.phase.kind !== 'play') {
    throw new Error('The trick has no winner.');
  }

  const spadesBroken =
    match.phase.spadesBroken || trick.some((play) => play.card.suit === 'spades');
  const nextPlayers = players.map((player) =>
    player.id === winner.playerId
      ? { ...player, tricks: player.tricks + 1 }
      : player,
  );

  if (nextPlayers.every((player) => player.hand.length === 0)) {
    return award(match, nextPlayers);
  }

  return {
    ...match,
    players: nextPlayers,
    currentPlayerId: winner.playerId,
    phase: { kind: 'play', trick: [], spadesBroken },
  };
}

function award(match: Match, players: Player[]): Match {
  const settled = settleTeams(
    match.teams.map((team) => ({
      bids: team.playerIds.map(
        (id) => players.find((player) => player.id === id)?.bid ?? 0,
      ),
      tricks: team.playerIds.map(
        (id) => players.find((player) => player.id === id)?.tricks ?? 0,
      ),
      score: team.score,
      bags: team.bags,
    })),
  );
  const teams = match.teams.map((team, index) => ({
    ...team,
    score: settled[index]?.score ?? team.score,
    bags: settled[index]?.bags ?? team.bags,
  })) as [Team, Team];
  const lastHand = teams.map((team, index) => ({
    playerIds: team.playerIds,
    points: settled[index]?.delta ?? 0,
  }));
  const winnerId = winnerOf(teams, players);

  if (winnerId) {
    return {
      ...match,
      players,
      teams,
      currentPlayerId: winnerId,
      phase: { kind: 'finished', winnerId },
      lastHand,
    };
  }

  const leader = players[0];

  if (!leader) {
    throw new Error('The leader is not seated.');
  }

  const cleared = players.map((player) => ({
    ...player,
    bid: null,
    tricks: 0,
  }));

  return beginHand(
    cleared,
    teams,
    match.handNumber + 1,
    lastHand,
    leader.id,
    match.shuffle,
  );
}

function winnerOf(teams: readonly Team[], players: readonly Player[]): string | null {
  if (!teams.some((team) => team.score >= spadesTarget || team.score <= -200)) {
    return null;
  }

  const ranked = [...teams].sort((left, right) => {
    if (right.score !== left.score) {
      return right.score - left.score;
    }

    return teamSeat(left, players) - teamSeat(right, players);
  });
  const winner = ranked[0];

  return winner?.playerIds[0] ?? null;
}

function teamSeat(team: Team, players: readonly Player[]): number {
  const seats = team.playerIds.map(
    (id) => players.find((player) => player.id === id)?.seat ?? 99,
  );

  return Math.min(...seats);
}

function partnerships(players: readonly Player[]): [Team, Team] {
  const even = players
    .filter((player) => player.seat % 2 === 0)
    .sort((left, right) => left.seat - right.seat);
  const odd = players
    .filter((player) => player.seat % 2 === 1)
    .sort((left, right) => left.seat - right.seat);
  const north = pair(even);
  const east = pair(odd);

  return [
    { playerIds: north, score: 0, bags: 0 },
    { playerIds: east, score: 0, bags: 0 },
  ];
}

function pair(players: readonly Player[]): [string, string] {
  const first = players[0];
  const second = players[1];

  if (!first || !second) {
    throw new Error('Spades partnerships need four seats.');
  }

  return [first.id, second.id];
}

function playOrder<T extends Seat>(players: readonly T[], leaderId: string): T[] {
  const seated = [...players].sort((left, right) => left.seat - right.seat);
  const index = seated.findIndex((player) => player.id === leaderId);

  if (index < 0) {
    throw new Error('The leader is not seated.');
  }

  return [...seated.slice(index), ...seated.slice(0, index)];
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
    bid: null,
    tricks: 0,
  }));
}

function followsSuit(hand: readonly Card[], lead: Suit, card: Card): boolean {
  if (card.suit === lead) {
    return true;
  }

  return !hand.some((other) => other.suit === lead);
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

function nextPlayer(players: readonly Player[], playerId: string): Player {
  const index = players.findIndex((player) => player.id === playerId);
  const next = players[(index + 1) % players.length];

  if (!next) {
    throw new Error('The table has no next player.');
  }

  return next;
}
