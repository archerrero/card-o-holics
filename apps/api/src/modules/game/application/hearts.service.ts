import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  EventBus,
  ROOM_STARTED,
  type RoomStartedPayload,
} from '../../../infrastructure/events/index.js';
import { shuffleSecure } from '../cards/shuffle.js';
import {
  createMatch,
  passCards,
  playCard,
  rejectionMessage,
} from '../hearts/match.js';
import { viewFor, type HeartsView } from '../hearts/view.js';
import { applyMove, MatchTables, type MoveResponse } from './match-tables.js';

@Injectable()
export class HeartsService implements OnModuleInit {
  private readonly tables: MatchTables<ReturnType<typeof createMatch>>;

  constructor(private readonly events: EventBus) {
    this.tables = new MatchTables(events, (match) =>
      match.phase.kind === 'finished' ? match.phase.winnerId : null,
    );
  }

  onModuleInit(): void {
    this.events.subscribe<RoomStartedPayload>(ROOM_STARTED, (event) => {
      if (event.payload.gameId !== 'hearts') {
        return;
      }

      this.tables.open(
        event.payload,
        createMatch({
          players: event.payload.players.map((player) => ({
            id: player.userId,
            nickname: player.nickname,
            seat: player.seat,
          })),
          shuffle: shuffleSecure,
        }),
      );
    });
  }

  view(code: string, userId: string): HeartsView | null {
    const match = this.tables.match(code);

    return match ? viewFor(match, userId) : null;
  }

  pass(code: string, userId: string, cardIds: readonly string[]): MoveResponse {
    return applyMove(
      this.tables,
      code,
      (match) => passCards(match, userId, cardIds),
      rejectionMessage,
    );
  }

  play(code: string, userId: string, cardId: string): MoveResponse {
    return applyMove(
      this.tables,
      code,
      (match) => playCard(match, userId, cardId),
      rejectionMessage,
    );
  }
}
