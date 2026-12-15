import type { DomainEvent } from './domain-event.js';

export const FRIENDS_OF = 'identity.friends-of';

export type FriendsOfPayload = {
  userId: string;
  friendIds: string[];
};

export function friendsOfEvent(
  payload: FriendsOfPayload,
): DomainEvent<FriendsOfPayload> {
  return {
    name: FRIENDS_OF,
    payload,
    occurredAt: new Date(),
  };
}
