import type { DomainEvent } from '../../../infrastructure/events/domain-event.js';
import { EventBus } from '../../../infrastructure/events/event-bus.js';
import {
  PRESENCE_OF,
  presenceOfEvent,
  type PresenceOfPayload,
} from '../../../infrastructure/events/presence-of.event.js';
import { onlineWindowMs, PresenceService } from './presence.service.js';

class RecordingBus extends EventBus {
  private handler: ((event: DomainEvent<PresenceOfPayload>) => void) | null =
    null;

  publish<TPayload>(event: DomainEvent<TPayload>): void {
    if (event.name === PRESENCE_OF) {
      this.handler?.(event as DomainEvent<PresenceOfPayload>);
    }
  }

  subscribe<TPayload>(
    name: string,
    handler: (event: DomainEvent<TPayload>) => void,
  ): void {
    if (name === PRESENCE_OF) {
      this.handler = handler as (event: DomainEvent<PresenceOfPayload>) => void;
    }
  }
}

describe('PresenceService', () => {
  it('keeps a player online until the heartbeat window closes', () => {
    const presence = new PresenceService(new RecordingBus());
    const now = 10_000;

    presence.touch('ada', now);

    expect(presence.isOnline('ada', now + onlineWindowMs - 1)).toBe(true);
    expect(presence.isOnline('ada', now + onlineWindowMs)).toBe(false);
    expect(presence.isOnline('grace', now)).toBe(false);
  });

  it('marks a player offline only for the heartbeat they are leaving', () => {
    const presence = new PresenceService(new RecordingBus());
    const first = presence.touch('ada', 1_000);
    const second = presence.touch('ada', 2_000);

    presence.leave('ada', first);

    expect(presence.isOnline('ada', 2_001)).toBe(true);

    presence.leave('ada', second);

    expect(presence.isOnline('ada', 2_002)).toBe(false);
  });

  it('answers which of a set of players are online', () => {
    const bus = new RecordingBus();
    const presence = new PresenceService(bus);
    presence.onModuleInit();
    presence.touch('ada');

    const payload: PresenceOfPayload = {
      userIds: ['ada', 'grace'],
      onlineIds: [],
    };
    bus.publish(presenceOfEvent(payload));

    expect(payload.onlineIds).toEqual(['ada']);
  });
});
