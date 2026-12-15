import { gameCatalog } from '@entities/game';

export type LobbyRoom = {
  id: string;
  code: string;
  name: string;
  gameTitle: string;
  beta: boolean;
  hostName: string;
  status: string;
  seatCount: number;
  listed: boolean;
  saved: boolean;
  playerCount: number;
  seated: boolean;
  isHost: boolean;
};

type LobbyRoomSource = {
  id: string;
  code: string;
  name: string;
  gameId: string;
  hostId: string;
  status: string;
  seatCount: number;
  listed: boolean;
  saved: boolean;
  players: readonly { userId: string; nickname: string }[];
};

export function toLobbyRoom(
  room: LobbyRoomSource,
  userId: string | null,
): LobbyRoom {
  const host = room.players.find((player) => player.userId === room.hostId);
  const game = gameCatalog.find((item) => item.id === room.gameId);

  return {
    id: room.id,
    code: room.code,
    name: room.name,
    gameTitle: game?.title ?? room.gameId,
    beta: game?.beta === true,
    hostName:
      host?.nickname ??
      (userId !== null && room.hostId === userId ? 'You' : 'A friend'),
    status: room.status,
    seatCount: room.seatCount,
    listed: room.listed,
    saved: room.saved,
    playerCount: room.players.length,
    seated: userId !== null && room.players.some((player) => player.userId === userId),
    isHost: userId !== null && room.hostId === userId,
  };
}

export function roomStatusLabel(status: string): string {
  if (status === 'playing') {
    return 'In play';
  }

  if (status === 'between-hands') {
    return 'Between hands';
  }

  if (status === 'closed') {
    return 'Saved';
  }

  return 'Waiting';
}

export function roomAction(room: LobbyRoom): { label: string; enabled: boolean } {
  if (room.seated) {
    return { label: 'Open', enabled: true };
  }

  if (room.status === 'closed') {
    return room.isHost
      ? { label: 'Open', enabled: true }
      : { label: 'Not open', enabled: false };
  }

  if (room.playerCount >= room.seatCount) {
    return { label: 'Full', enabled: false };
  }

  return { label: 'Join', enabled: true };
}
