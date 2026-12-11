import { Global, Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { EventBus } from './event-bus.js';
import { InProcessEventBus } from './in-process-event-bus.js';

@Global()
@Module({
  imports: [EventEmitterModule.forRoot()],
  providers: [
    {
      provide: EventBus,
      useClass: InProcessEventBus,
    },
  ],
  exports: [EventBus],
})
export class EventsModule {}
