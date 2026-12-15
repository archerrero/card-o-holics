import type { DomainEvent } from './domain-event.js';

export const SEAT_REQUESTED = 'room.seat-requested';

export type SeatRequestedPayload = {
  hostId: string;
  hostNickname: string;
  code: string;
  player: { id: string; nickname: string };
  botUrl: string | null;
  error: string | null;
  notice: string | null;
};

export function seatRequestedEvent(
  payload: SeatRequestedPayload,
): DomainEvent<SeatRequestedPayload> {
  return {
    name: SEAT_REQUESTED,
    payload,
    occurredAt: new Date(),
  };
}
