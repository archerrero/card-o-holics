import { Injectable, type OnModuleInit } from '@nestjs/common';
import { EventBus } from './event-bus.js';
import { moduleRegisteredEvent } from './module-registered.event.js';

@Injectable()
export class RegisterContextService implements OnModuleInit {
  constructor(
    private readonly eventBus: EventBus,
    private readonly contextName: string,
  ) {}

  onModuleInit(): void {
    this.eventBus.publish(moduleRegisteredEvent(this.contextName));
  }
}
