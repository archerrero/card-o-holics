export const gameRules = {
  bluff: { min: 2, max: 6, opening: 6 },
  books: { min: 2, max: 6, opening: 4 },
  hearts: { min: 4, max: 4, opening: 4 },
  spades: { min: 4, max: 4, opening: 4 },
  president: { min: 4, max: 6, opening: 4 },
} as const;

export type PlayableGameId = keyof typeof gameRules;

const titles: Record<PlayableGameId, string> = {
  bluff: 'Bluff',
  books: 'Books',
  hearts: 'Hearts',
  spades: 'Spades',
  president: 'President',
};

export function isPlayableGame(gameId: string): gameId is PlayableGameId {
  return gameId in gameRules;
}

export function playableGameId(gameId: string): PlayableGameId {
  return isPlayableGame(gameId) ? gameId : 'bluff';
}

export function seatCountMessage(gameId: PlayableGameId): string {
  const rules = gameRules[gameId];

  if (rules.min === rules.max) {
    return `${titles[gameId]} uses ${rules.min} seats.`;
  }

  return `Choose between ${rules.min} and ${rules.max} seats.`;
}

export function startMessage(gameId: PlayableGameId): string {
  const rules = gameRules[gameId];

  if (gameId === 'bluff') {
    return 'Seat at least two players before starting.';
  }

  if (rules.min === rules.max) {
    return `${titles[gameId]} needs ${rules.min} players.`;
  }

  return `${titles[gameId]} needs ${rules.min} to ${rules.max} players.`;
}
