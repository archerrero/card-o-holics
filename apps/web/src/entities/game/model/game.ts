export type GameRule = {
  heading: string;
  lines: readonly string[];
};

export type CatalogGame = {
  id: string;
  title: string;
  blurb: string;
  playersLabel: string;
  minPlayers: number;
  maxPlayers: number;
  rules: readonly GameRule[];
  playable?: boolean;
  beta?: boolean;
};

export type PlayedGame = {
  id: string;
  catalogGameId: string;
  title: string;
  playedWith: string;
  playedAtLabel: string;
  outcome: string;
};
