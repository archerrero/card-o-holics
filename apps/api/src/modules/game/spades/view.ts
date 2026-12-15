import type { Card } from '../cards/deck.js';
import { spadesTarget, type Match, type TeamDelta } from './match.js';

export type SpadesPlayerView = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
  bid: number | null;
  tricks: number;
};

export type SpadesView = {
  you: { id: string; hand: Card[]; bid: number | null; tricks: number };
  players: SpadesPlayerView[];
  teams: {
    playerIds: [string, string];
    score: number;
    bags: number;
  }[];
  handNumber: number;
  phase: 'bid' | 'play' | 'finished';
  currentPlayerId: string;
  trick: { playerId: string; card: Card }[];
  spadesBroken: boolean;
  canAct: boolean;
  winnerId: string | null;
  lastHand: TeamDelta[] | null;
  target: number;
};

export function viewFor(match: Match, playerId: string): SpadesView | null {
  const you = match.players.find((player) => player.id === playerId);

  if (!you) {
    return null;
  }

  return {
    you: { id: you.id, hand: you.hand, bid: you.bid, tricks: you.tricks },
    players: match.players.map((player) => ({
      id: player.id,
      nickname: player.nickname,
      seat: player.seat,
      cardCount: player.hand.length,
      bid: player.bid,
      tricks: player.tricks,
    })),
    teams: match.teams.map((team) => ({
      playerIds: team.playerIds,
      score: team.score,
      bags: team.bags,
    })),
    handNumber: match.handNumber,
    phase: match.phase.kind,
    currentPlayerId: match.currentPlayerId,
    trick: match.phase.kind === 'play' ? match.phase.trick : [],
    spadesBroken: match.phase.kind === 'play' ? match.phase.spadesBroken : false,
    canAct: match.phase.kind !== 'finished' && match.currentPlayerId === playerId,
    winnerId: match.phase.kind === 'finished' ? match.phase.winnerId : null,
    lastHand: match.lastHand,
    target: spadesTarget,
  };
}
