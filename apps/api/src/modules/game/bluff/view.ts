import type { Card, ClaimRank } from './cards.js';
import type { Match, Reveal } from './match.js';

export type PublicPlayer = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
};

export type PileCard = {
  id: string;
  card: Card | null;
};

export type ClaimView = {
  playerId: string;
  rank: ClaimRank;
  count: number;
  cards: PileCard[];
};

export type BluffView = {
  you: { id: string; hand: Card[] };
  players: PublicPlayer[];
  pileCount: number;
  currentPlayerId: string;
  phase: Match['phase']['kind'];
  claim: ClaimView | null;
  suggestedRank: ClaimRank;
  reveal: Reveal | null;
  winnerId: string | null;
  canPlay: boolean;
  canBluff: boolean;
  discarded: Card[];
  buried: PileCard[];
};

export function viewFor(match: Match, playerId: string): BluffView | null {
  const you = match.players.find((player) => player.id === playerId);

  if (!you) {
    return null;
  }

  const phase = match.phase;
  const shown = shownPile(match, playerId);

  return {
    you: { id: you.id, hand: you.hand },
    players: match.players.map((player) => ({
      id: player.id,
      nickname: player.nickname,
      seat: player.seat,
      cardCount: player.hand.length,
    })),
    pileCount: match.pile.length,
    currentPlayerId: match.currentPlayerId,
    phase: phase.kind,
    claim:
      phase.kind === 'answer'
        ? {
            playerId: phase.play.playerId,
            rank: phase.play.rank,
            count: phase.play.cards.length,
            cards: shown.cards,
          }
        : null,
    suggestedRank: match.suggestedRank,
    reveal: match.lastReveal,
    winnerId: match.phase.kind === 'finished' ? match.phase.winnerId : null,
    canPlay: phase.kind !== 'finished' && match.currentPlayerId === playerId,
    canBluff: phase.kind === 'answer' && match.currentPlayerId === playerId,
    discarded: match.discarded,
    buried: shown.buried,
  };
}

function shownPile(
  match: Match,
  playerId: string,
): { cards: PileCard[]; buried: PileCard[] } {
  if (match.phase.kind !== 'answer') {
    return { cards: [], buried: [] };
  }

  const play = match.phase.play;
  const challenged = new Set(play.cards.map((card) => card.id));

  return {
    cards: play.cards.map((card) => ({
      id: card.id,
      card: play.playerId === playerId ? card : null,
    })),
    buried: match.pile
      .filter((card) => !challenged.has(card.id))
      .map((card) => ({ id: card.id, card: null })),
  };
}
