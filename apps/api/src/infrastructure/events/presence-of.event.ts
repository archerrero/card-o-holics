import type { DomainEvent } from './domain-event.js';

export const PRESENCE_OF = 'identity.presence-of';

export type PresenceOfPayload = {
  userIds: string[];
  onlineIds: string[];
};

export function presenceOfEvent(
  payload: PresenceOfPayload,
): DomainEvent<PresenceOfPayload> {
  return {
    name: PRESENCE_OF,
    payload,
    occurredAt: new Date(),
  };
}
