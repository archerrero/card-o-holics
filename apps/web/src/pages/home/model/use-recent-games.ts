import type { PlayedGame } from '@entities/game';
import type { Loadable } from './loadable.ts';

const sampleRecentGames: readonly PlayedGame[] = [
  {
    id: 'recent-crazy-eights',
    catalogGameId: 'crazy-eights',
    title: 'Crazy Eights',
    playedWith: 'Mina and Sam',
    playedAtLabel: 'Yesterday',
    outcome: 'You won',
  },
  {
    id: 'recent-spades',
    catalogGameId: 'spades',
    title: 'Spades',
    playedWith: 'Alex',
    playedAtLabel: 'Three nights ago',
    outcome: 'Lost by 40',
  },
  {
    id: 'recent-rummy',
    catalogGameId: 'rummy',
    title: 'Rummy',
    playedWith: 'Jules',
    playedAtLabel: 'Last week',
    outcome: 'Ended in a draw',
  },
];

/** Sample history until played hands are stored. */
export function useRecentGames(): Loadable<PlayedGame> {
  return { status: 'ready', items: sampleRecentGames };
}
