import type { Card, Rank } from '../cards/deck.js';
import type { LastAsk, Match, OpenAsk } from './match.js';

export type BooksPlayerView = {
  id: string;
  nickname: string;
  seat: number;
  cardCount: number;
  books: Rank[];
};

export type BooksView = {
  you: { id: string; hand: Card[]; books: Rank[] };
  players: BooksPlayerView[];
  stockCount: number;
  currentPlayerId: string;
  phase: 'play' | 'finished';
  ask: OpenAsk | null;
  last: LastAsk | null;
  canAsk: boolean;
  canGuess: boolean;
  canName: boolean;
  winnerId: string | null;
};

export function viewFor(match: Match, playerId: string): BooksView | null {
  const you = match.players.find((player) => player.id === playerId);

  if (!you) {
    return null;
  }

  const asking = match.phase.kind === 'play' && match.currentPlayerId === playerId;
  const ask = match.phase.kind === 'play' ? match.phase.ask : null;

  return {
    you: { id: you.id, hand: you.hand, books: [...you.books] },
    players: match.players.map((player) => ({
      id: player.id,
      nickname: player.nickname,
      seat: player.seat,
      cardCount: player.hand.length,
      books: [...player.books],
    })),
    stockCount: match.stock.length,
    currentPlayerId: match.currentPlayerId,
    phase: match.phase.kind,
    ask,
    last: match.last,
    canAsk: asking && ask === null && you.hand.length > 0,
    canGuess: asking && ask?.step === 'count',
    canName: asking && ask?.step === 'suits',
    winnerId: match.phase.kind === 'finished' ? match.phase.winnerId : null,
  };
}
