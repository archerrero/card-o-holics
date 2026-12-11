import type { Provider } from '@nestjs/common';
import { EventBus } from './event-bus.js';
import { RegisterContextService } from './register-context.service.js';

export function registerContext(contextName: string): Provider {
  return {
    provide: RegisterContextService,
    useFactory: (eventBus: EventBus): RegisterContextService =>
      new RegisterContextService(eventBus, contextName),
    inject: [EventBus],
  };
}
