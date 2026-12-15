import { Module } from '@nestjs/common';
import { registerContext } from '../../infrastructure/events/index.js';
import { BluffBots } from './application/bluff-bots.js';
import { BooksBots } from './application/books-bots.js';
import { BooksService } from './application/books.service.js';
import { HeartsService } from './application/hearts.service.js';
import { MatchesService } from './application/matches.service.js';
import { PresidentService } from './application/president.service.js';
import { SpadesService } from './application/spades.service.js';
import { BluffGateway } from './presentation/bluff.gateway.js';
import { BooksGateway } from './presentation/books.gateway.js';
import { HeartsGateway } from './presentation/hearts.gateway.js';
import { PresidentGateway } from './presentation/president.gateway.js';
import { SpadesGateway } from './presentation/spades.gateway.js';

@Module({
  providers: [
    registerContext('game'),
    MatchesService,
    BluffBots,
    BooksService,
    BooksBots,
    HeartsService,
    SpadesService,
    PresidentService,
    BluffGateway,
    BooksGateway,
    HeartsGateway,
    SpadesGateway,
    PresidentGateway,
  ],
})
export class GameModule {}
