import type { DomainEvent } from './domain-event.js';

export const MATCH_FINISHED = 'match.finished';

export type MatchFinishedPayload = {
  roomId: string;
  winnerId: string;
};

export function matchFinishedEvent(
  payload: MatchFinishedPayload,
): DomainEvent<MatchFinishedPayload> {
  return {
    name: MATCH_FINISHED,
    payload,
    occurredAt: new Date(),
  };
}
