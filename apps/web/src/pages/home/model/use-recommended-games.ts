import { gameCatalog, type CatalogGame } from '@entities/game';
import type { Loadable } from './loadable.ts';

const recommendedGameIds = ['bluff', 'books', 'spades', 'hearts', 'president'];

/** A fixed short list until recommendations are chosen for the player. */
export function useRecommendedGames(): Loadable<CatalogGame> {
  const items = recommendedGameIds.flatMap((id) => {
    const game = gameCatalog.find((candidate) => candidate.id === id);
    return game ? [game] : [];
  });

  return { status: 'ready', items };
}
