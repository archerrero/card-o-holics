import type { DomainEvent } from './domain-event.js';

export const BLUFF_UPDATED = 'bluff.updated';

export type BluffUpdatedPayload = {
  code: string;
};

export function bluffUpdatedEvent(
  payload: BluffUpdatedPayload,
): DomainEvent<BluffUpdatedPayload> {
  return {
    name: BLUFF_UPDATED,
    payload,
    occurredAt: new Date(),
  };
}
