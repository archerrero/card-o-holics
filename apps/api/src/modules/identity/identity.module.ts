import { Module } from '@nestjs/common';
import { registerContext } from '../../infrastructure/events/index.js';

@Module({
  providers: [registerContext('identity')],
})
export class IdentityModule {}
