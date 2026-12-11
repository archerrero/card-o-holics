import type { DomainEvent } from '../../../infrastructure/events/domain-event.js';
import { EventBus } from '../../../infrastructure/events/event-bus.js';
import { moduleRegisteredEvent } from '../../../infrastructure/events/module-registered.event.js';
import { ApiInfoService } from './api-info.service.js';

class RecordingEventBus extends EventBus {
  private readonly handlers = new Map<
    string,
    Array<(event: DomainEvent<unknown>) => void>
  >();

  publish<TPayload>(event: DomainEvent<TPayload>): void {
    const handlers = this.handlers.get(event.name) ?? [];
    for (const handler of handlers) {
      handler(event);
    }
  }

  subscribe<TPayload>(
    name: string,
    handler: (event: DomainEvent<TPayload>) => void,
  ): void {
    const handlers = this.handlers.get(name) ?? [];
    handlers.push(handler as (event: DomainEvent<unknown>) => void);
    this.handlers.set(name, handlers);
  }
}

describe('ApiInfoService', () => {
  it('lists identity, lobby, and game after they register', () => {
    const eventBus = new RecordingEventBus();
    const service = new ApiInfoService(eventBus);

    eventBus.publish(moduleRegisteredEvent('identity'));
    eventBus.publish(moduleRegisteredEvent('lobby'));
    eventBus.publish(moduleRegisteredEvent('game'));

    expect(service.getApiInfo()).toEqual({
      name: 'card-o-holics',
      version: '0.0.1',
      modules: ['game', 'identity', 'lobby'],
    });
  });
});
