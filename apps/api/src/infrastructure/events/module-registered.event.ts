import type { DomainEvent } from './domain-event.js';

export const MODULE_REGISTERED = 'module.registered';

export interface ModuleRegisteredPayload {
  name: string;
}

export function moduleRegisteredEvent(
  contextName: string,
): DomainEvent<ModuleRegisteredPayload> {
  return {
    name: MODULE_REGISTERED,
    payload: { name: contextName },
    occurredAt: new Date(),
  };
}
