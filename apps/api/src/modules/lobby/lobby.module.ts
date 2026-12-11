import { Module } from '@nestjs/common';
import { registerContext } from '../../infrastructure/events/index.js';

@Module({
  providers: [registerContext('lobby')],
})
export class LobbyModule {}
