import type { DomainEvent } from './domain-event.js';

export const ROOM_STARTED = 'room.started';

export type RoomStartedPlayer = {
  userId: string;
  nickname: string;
  seat: number;
  botUrl: string | null;
};

export type RoomStartedPayload = {
  roomId: string;
  code: string;
  gameId: string;
  leaderId: string;
  cardsEach: number;
  players: RoomStartedPlayer[];
};

export function roomStartedEvent(
  payload: RoomStartedPayload,
): DomainEvent<RoomStartedPayload> {
  return {
    name: ROOM_STARTED,
    payload,
    occurredAt: new Date(),
  };
}
