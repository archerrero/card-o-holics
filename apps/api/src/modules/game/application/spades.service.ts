import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  EventBus,
  ROOM_STARTED,
  type RoomStartedPayload,
} from '../../../infrastructure/events/index.js';
import { shuffleSecure } from '../cards/shuffle.js';
import { bid, createMatch, playCard, rejectionMessage } from '../spades/match.js';
import { viewFor, type SpadesView } from '../spades/view.js';
import { applyMove, MatchTables, type MoveResponse } from './match-tables.js';

@Injectable()
export class SpadesService implements OnModuleInit {
  private readonly tables: MatchTables<ReturnType<typeof createMatch>>;

  constructor(private readonly events: EventBus) {
    this.tables = new MatchTables(events, (match) =>
      match.phase.kind === 'finished' ? match.phase.winnerId : null,
    );
  }

  onModuleInit(): void {
    this.events.subscribe<RoomStartedPayload>(ROOM_STARTED, (event) => {
      if (event.payload.gameId !== 'spades') {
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

  view(code: string, userId: string): SpadesView | null {
    const match = this.tables.match(code);

    return match ? viewFor(match, userId) : null;
  }

  bid(code: string, userId: string, amount: number): MoveResponse {
    return applyMove(
      this.tables,
      code,
      (match) => bid(match, userId, amount),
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
