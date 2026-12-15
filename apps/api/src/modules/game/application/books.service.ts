import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  booksUpdatedEvent,
  EventBus,
  ROOM_STARTED,
  type RoomStartedPayload,
} from '../../../infrastructure/events/index.js';
import { shuffleSecure } from '../cards/shuffle.js';
import {
  ask,
  createMatch,
  guessCount,
  nameSuits,
  rejectionMessage,
} from '../books/match.js';
import { viewFor, type BooksView } from '../books/view.js';
import { applyMove, MatchTables, type MoveResponse } from './match-tables.js';

@Injectable()
export class BooksService implements OnModuleInit {
  private readonly tables: MatchTables<ReturnType<typeof createMatch>>;
  private readonly botIds = new Map<string, ReadonlySet<string>>();

  constructor(private readonly events: EventBus) {
    this.tables = new MatchTables(events, (match) =>
      match.phase.kind === 'finished' ? match.phase.winnerId : null,
    );
  }

  onModuleInit(): void {
    this.events.subscribe<RoomStartedPayload>(ROOM_STARTED, (event) => {
      if (event.payload.gameId !== 'books') {
        return;
      }

      this.botIds.set(
        roomCode(event.payload.code),
        new Set(
          event.payload.players.flatMap((player) =>
            player.botUrl ? [player.userId] : [],
          ),
        ),
      );
      this.tables.open(
        event.payload,
        createMatch({
          players: event.payload.players.map((player) => ({
            id: player.userId,
            nickname: player.nickname,
            seat: player.seat,
          })),
          leaderId: event.payload.leaderId,
          cardsEach: event.payload.cardsEach,
          shuffle: shuffleSecure,
        }),
      );
      this.touch(event.payload.code);
    });
  }

  currentBot(code: string): BooksView | null {
    const match = this.tables.match(code);

    if (!match || match.phase.kind === 'finished') {
      return null;
    }

    if (!this.botIds.get(roomCode(code))?.has(match.currentPlayerId)) {
      return null;
    }

    return viewFor(match, match.currentPlayerId);
  }

  view(code: string, userId: string): BooksView | null {
    const match = this.tables.match(code);

    return match ? viewFor(match, userId) : null;
  }

  ask(
    code: string,
    userId: string,
    targetId: string,
    rank: string,
  ): MoveResponse {
    return this.play(code, (match) => ask(match, userId, targetId, rank));
  }

  guess(code: string, userId: string, count: number): MoveResponse {
    return this.play(code, (match) => guessCount(match, userId, count));
  }

  name(code: string, userId: string, suits: readonly string[]): MoveResponse {
    return this.play(code, (match) => nameSuits(match, userId, suits));
  }

  private play(
    code: string,
    move: (
      match: ReturnType<typeof createMatch>,
    ) => ReturnType<typeof ask>,
  ): MoveResponse {
    const result = applyMove(this.tables, code, move, rejectionMessage);

    if (result.ok) {
      this.touch(code);
    }

    return result;
  }

  private touch(code: string): void {
    this.events.publish(booksUpdatedEvent({ code: roomCode(code) }));
  }
}

function roomCode(code: string): string {
  return code.trim().toUpperCase();
}
