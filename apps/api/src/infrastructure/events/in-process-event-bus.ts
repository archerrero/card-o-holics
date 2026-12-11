import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { DomainEvent } from './domain-event.js';
import { EventBus } from './event-bus.js';

@Injectable()
export class InProcessEventBus extends EventBus {
  private readonly pending = new Map<string, DomainEvent<unknown>[]>();

  constructor(private readonly emitter: EventEmitter2) {
    super();
  }

  publish<TPayload>(event: DomainEvent<TPayload>): void {
    if (this.emitter.listeners(event.name).length === 0) {
      const queued = this.pending.get(event.name) ?? [];
      queued.push(event);
      this.pending.set(event.name, queued);
      return;
    }

    this.emitter.emit(event.name, event);
  }

  subscribe<TPayload>(
    name: string,
    handler: (event: DomainEvent<TPayload>) => void,
  ): void {
    this.emitter.on(name, handler);
    const queued = this.pending.get(name) ?? [];
    this.pending.delete(name);
    for (const event of queued) {
      handler(event as DomainEvent<TPayload>);
    }
  }
}
