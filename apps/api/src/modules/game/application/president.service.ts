import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  EventBus,
  ROOM_STARTED,
  type RoomStartedPayload,
} from '../../../infrastructure/events/index.js';
import { shuffleSecure } from '../cards/shuffle.js';
import { createMatch, pass, play, rejectionMessage } from '../president/match.js';
import { viewFor, type PresidentView } from '../president/view.js';
import { applyMove, MatchTables, type MoveResponse } from './match-tables.js';

@Injectable()
export class PresidentService implements OnModuleInit {
  private readonly tables: MatchTables<ReturnType<typeof createMatch>>;

  constructor(private readonly events: EventBus) {
    this.tables = new MatchTables(events, (match) =>
      match.phase.kind === 'finished' ? match.phase.winnerId : null,
    );
  }

  onModuleInit(): void {
    this.events.subscribe<RoomStartedPayload>(ROOM_STARTED, (event) => {
      if (event.payload.gameId !== 'president') {
        return;
      }

      this.tables.open(
        event.payload,
        createMatch({
          leaderId: event.payload.leaderId,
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

  view(code: string, userId: string): PresidentView | null {
    const match = this.tables.match(code);

    return match ? viewFor(match, userId) : null;
  }

  play(code: string, userId: string, cardIds: readonly string[]): MoveResponse {
    return applyMove(
      this.tables,
      code,
      (match) => play(match, userId, cardIds),
      rejectionMessage,
    );
  }

  pass(code: string, userId: string): MoveResponse {
    return applyMove(
      this.tables,
      code,
      (match) => pass(match, userId),
      rejectionMessage,
    );
  }
}
