import { parseRoomSettings } from '@entities/room';

export type CreateRoomCommand = {
  name: string;
  gameId: string;
  seatCount: number;
  listed: boolean;
  permanent: boolean;
};

export type CreateRoomInput = {
  name: string;
  gameId: string;
  seatCount: number;
  listed: boolean;
  permanent: boolean;
  gameIds: readonly string[];
  minPlayers: number;
  maxPlayers: number;
};

export type CreateRoomResult =
  | { status: 'invalid'; message: string }
  | { status: 'not-connected'; command: CreateRoomCommand };

export function resolveGameId(
  gameId: string | null,
  gameIds: readonly string[],
): string {
  if (gameId !== null && gameIds.includes(gameId)) {
    return gameId;
  }

  return gameIds[0] ?? '';
}

/** Checks the draft before the room is opened. */
export function createRoom(input: CreateRoomInput): CreateRoomResult {
  const settings = parseRoomSettings(
    {
      name: input.name,
      seatCount: input.seatCount,
      listed: input.listed,
    },
    { min: input.minPlayers, max: input.maxPlayers },
  );

  if (!settings.ok) {
    return { status: 'invalid', message: settings.message };
  }

  if (!input.gameIds.includes(input.gameId)) {
    return {
      status: 'invalid',
      message: 'Choose a game for this room.',
    };
  }

  return {
    status: 'not-connected',
    command: {
      name: settings.settings.name,
      gameId: input.gameId,
      seatCount: settings.settings.seatCount,
      listed: settings.settings.listed,
      permanent: input.permanent,
    },
  };
}
