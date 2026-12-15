import type { Card, Rank } from '../cards/deck.js';
import type { Match } from './match.js';

export type PresidentPlayerView = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
  passed: boolean;
};

export type PresidentView = {
  you: { id: string; hand: Card[] };
  players: PresidentPlayerView[];
  phase: 'lead' | 'answer' | 'finished';
  currentPlayerId: string;
  pile: Card[];
  pileRank: Rank | null;
  pileCount: number;
  canPlay: boolean;
  canPass: boolean;
  winnerId: string | null;
};

export function viewFor(match: Match, playerId: string): PresidentView | null {
  const you = match.players.find((player) => player.id === playerId);

  if (!you) {
    return null;
  }

  const phase = match.phase;
  const passed = phase.kind === 'answer' ? phase.passed : [];

  return {
    you: { id: you.id, hand: you.hand },
    players: match.players.map((player) => ({
      id: player.id,
      nickname: player.nickname,
      seat: player.seat,
      cardCount: player.hand.length,
      passed: passed.includes(player.id),
    })),
    phase: match.phase.kind,
    currentPlayerId: match.currentPlayerId,
    pile: match.pile,
    pileRank: phase.kind === 'answer' ? phase.play.rank : null,
    pileCount: phase.kind === 'answer' ? phase.play.cards.length : 0,
    canPlay: phase.kind !== 'finished' && match.currentPlayerId === playerId,
    canPass: phase.kind === 'answer' && match.currentPlayerId === playerId,
    winnerId: match.phase.kind === 'finished' ? match.phase.winnerId : null,
  };
}
