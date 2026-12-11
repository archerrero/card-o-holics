import type { DomainEvent } from './domain-event.js';

export abstract class EventBus {
  abstract publish<TPayload>(event: DomainEvent<TPayload>): void;

  abstract subscribe<TPayload>(
    name: string,
    handler: (event: DomainEvent<TPayload>) => void,
  ): void;
}
