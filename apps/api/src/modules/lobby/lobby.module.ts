import { Module } from '@nestjs/common';
import { registerContext } from '../../infrastructure/events/index.js';
import { RoomsService } from './application/rooms.service.js';
import { SavedRoomsRepository } from './application/saved-rooms.repository.js';
import { RoomPlayerResolver } from './presentation/room-player.resolver.js';
import { RoomResolver } from './presentation/room.resolver.js';

@Module({
  providers: [
    registerContext('lobby'),
    SavedRoomsRepository,
    RoomsService,
    RoomResolver,
    RoomPlayerResolver,
  ],
})
export class LobbyModule {}
