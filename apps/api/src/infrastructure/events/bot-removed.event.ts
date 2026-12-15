import type { DomainEvent } from './domain-event.js';

export const BOT_REMOVED = 'identity.bot-removed';

export type BotRemovedPayload = {
  userId: string;
  error: string | null;
};

export function botRemovedEvent(
  payload: BotRemovedPayload,
): DomainEvent<BotRemovedPayload> {
  return {
    name: BOT_REMOVED,
    payload,
    occurredAt: new Date(),
  };
}
