import { useQuery } from '@apollo/client/react';
import { gameCatalog } from '@entities/game';
import type { Room } from '@entities/room';
import { errorText, RoomsDocument } from '@shared/api';
import type { Loadable } from './loadable.ts';

/** Live lobby tables, including ones already in a hand. */
export function useActiveRooms(): Loadable<Room> {
  const rooms = useQuery(RoomsDocument, {
    pollInterval: 2500,
    fetchPolicy: 'cache-and-network',
  });

  if (rooms.loading && !rooms.data) {
    return { status: 'loading' };
  }

  if (rooms.error && !rooms.data) {
    return {
      status: 'error',
      message: errorText(rooms.error, 'Could not load rooms'),
    };
  }

  return {
    status: 'ready',
    items: (rooms.data?.rooms ?? []).map((room) => {
      const host = room.players.find((player) => player.userId === room.hostId);
      const game = gameCatalog.find((item) => item.id === room.gameId);

      return {
        id: room.id,
        name: room.name,
        gameTitle: game?.title ?? room.gameId,
        beta: game?.beta === true,
        hostName: host?.nickname ?? 'Host',
        playerCount: room.players.length,
        seatCount: room.seatCount,
        inviteCode: room.code,
      };
    }),
  };
}
