import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  EventBus,
  PRESENCE_OF,
  type PresenceOfPayload,
} from '../../../infrastructure/events/index.js';

/** A signed-in tab stays online until this long after its last heartbeat. */
export const onlineWindowMs = 45_000;

@Injectable()
export class PresenceService implements OnModuleInit {
  private readonly seenAt = new Map<string, number>();
  private readonly generation = new Map<string, number>();

  constructor(private readonly events: EventBus) {}

  onModuleInit(): void {
    this.events.subscribe<PresenceOfPayload>(PRESENCE_OF, (event) => {
      event.payload.onlineIds = event.payload.userIds.filter((userId) =>
        this.isOnline(userId),
      );
    });
  }

  /** Returns the generation a later departure must echo. */
  touch(userId: string, now = Date.now()): number {
    const generation = (this.generation.get(userId) ?? 0) + 1;
    this.generation.set(userId, generation);
    this.seenAt.set(userId, now);
    this.dropStale(now);

    return generation;
  }

  /** Ignores a departure that lost the race with a newer heartbeat. */
  leave(userId: string, generation: number): void {
    if (this.generation.get(userId) !== generation) {
      return;
    }

    this.seenAt.delete(userId);
    this.generation.delete(userId);
  }

  isOnline(userId: string, now = Date.now()): boolean {
    const seen = this.seenAt.get(userId);

    return seen !== undefined && now - seen < onlineWindowMs;
  }

  private dropStale(now: number): void {
    for (const [userId, seen] of this.seenAt) {
      if (now - seen >= onlineWindowMs) {
        this.seenAt.delete(userId);
        this.generation.delete(userId);
      }
    }
  }
}
