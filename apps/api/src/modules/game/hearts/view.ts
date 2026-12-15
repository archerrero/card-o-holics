import type { Card } from '../cards/deck.js';
import { heartsTarget, type HandPoints, type Match, type PassDirection } from './match.js';

export type HeartsPlayerView = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
  score: number;
  passed: boolean;
};

export type HeartsView = {
  you: { id: string; hand: Card[]; score: number };
  players: HeartsPlayerView[];
  handNumber: number;
  phase: 'pass' | 'play' | 'finished';
  passDirection: PassDirection;
  currentPlayerId: string;
  trick: { playerId: string; card: Card }[];
  heartsBroken: boolean;
  canAct: boolean;
  winnerId: string | null;
  lastHand: HandPoints[] | null;
  shotBy: string | null;
  target: number;
};

export function viewFor(match: Match, playerId: string): HeartsView | null {
  const you = match.players.find((player) => player.id === playerId);

  if (!you) {
    return null;
  }

  return {
    you: { id: you.id, hand: you.hand, score: you.score },
    players: match.players.map((player) => ({
      id: player.id,
      nickname: player.nickname,
      seat: player.seat,
      cardCount: player.hand.length,
      score: player.score,
      passed: match.phase.kind === 'pass' && player.id in match.phase.sent,
    })),
    handNumber: match.handNumber,
    phase: match.phase.kind,
    passDirection: match.passDirection,
    currentPlayerId: match.currentPlayerId,
    trick: match.phase.kind === 'play' ? match.phase.trick : [],
    heartsBroken: match.phase.kind === 'play' ? match.phase.heartsBroken : false,
    canAct:
      match.phase.kind === 'pass'
        ? !(playerId in match.phase.sent)
        : match.phase.kind === 'play' && match.currentPlayerId === playerId,
    winnerId: match.phase.kind === 'finished' ? match.phase.winnerId : null,
    lastHand: match.lastHand,
    shotBy: match.shotBy,
    target: heartsTarget,
  };
}
