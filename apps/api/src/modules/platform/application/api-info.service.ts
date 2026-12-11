import { Injectable } from '@nestjs/common';
import {
  EventBus,
  MODULE_REGISTERED,
  type ModuleRegisteredPayload,
} from '../../../infrastructure/events/index.js';
import type { ApiInfo } from '../presentation/api-info.model.js';

const API_NAME = 'card-o-holics';
const API_VERSION = '0.0.1';

@Injectable()
export class ApiInfoService {
  private readonly modules = new Set<string>();

  constructor(eventBus: EventBus) {
    eventBus.subscribe<ModuleRegisteredPayload>(MODULE_REGISTERED, (event) => {
      this.modules.add(event.payload.name);
    });
  }

  getApiInfo(): ApiInfo {
    return {
      name: API_NAME,
      version: API_VERSION,
      modules: [...this.modules].sort((left, right) =>
        left.localeCompare(right),
      ),
    };
  }
}
