import { randomInt } from 'node:crypto';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  bluffUpdatedEvent,
  EventBus,
  matchFinishedEvent,
  ROOM_STARTED,
  type RoomStartedPayload,
} from '../../../infrastructure/events/index.js';
import type { Card } from '../bluff/cards.js';
import {
  callBluff,
  createMatch,
  legalFallback,
  play,
  rejectionMessage,
  type BotAction,
} from '../bluff/match.js';
import { viewFor, type BluffView } from '../bluff/view.js';

type Table = {
  roomId: string;
  code: string;
  match: ReturnType<typeof createMatch>;
  bots: Map<string, string>;
};

export type MoveResponse = { ok: true } | { ok: false; message: string };

@Injectable()
export class MatchesService implements OnModuleInit {
  private readonly tables = new Map<string, Table>();
  private readonly roomByCode = new Map<string, string>();

  constructor(private readonly events: EventBus) {}

  onModuleInit(): void {
    this.events.subscribe<RoomStartedPayload>(ROOM_STARTED, (event) => {
      this.open(event.payload);
    });
  }

  view(code: string, userId: string): BluffView | null {
    const table = this.tableFor(code);

    return table ? viewFor(table.match, userId) : null;
  }

  play(
    code: string,
    userId: string,
    cardIds: readonly string[],
    rank: string,
  ): MoveResponse {
    return this.apply(code, (table) =>
      play(table.match, userId, cardIds, rank),
    );
  }

  bluff(code: string, userId: string, cardId: string): MoveResponse {
    return this.apply(code, (table) => callBluff(table.match, userId, cardId));
  }

  currentBot(code: string): { url: string; view: BluffView } | null {
    const table = this.tableFor(code);

    if (!table || table.match.phase.kind === 'finished') {
      return null;
    }

    const url = table.bots.get(table.match.currentPlayerId);

    if (!url) {
      return null;
    }

    const view = viewFor(table.match, table.match.currentPlayerId);

    return view ? { url, view } : null;
  }

  fallbackAction(code: string): BotAction | null {
    const table = this.tableFor(code);

    return table
      ? legalFallback(table.match, table.match.currentPlayerId)
      : null;
  }

  private open(payload: RoomStartedPayload): void {
    if (payload.gameId !== 'bluff') {
      return;
    }

    const match = createMatch({
      leaderId: payload.leaderId,
      players: payload.players.map((player) => ({
        id: player.userId,
        nickname: player.nickname,
        seat: player.seat,
      })),
      shuffle: shuffleSecure,
    });

    const bots = new Map(
      payload.players.flatMap((player) =>
        player.botUrl ? [[player.userId, player.botUrl] as const] : [],
      ),
    );

    this.tables.set(payload.roomId, {
      roomId: payload.roomId,
      code: payload.code,
      match,
      bots,
    });
    this.roomByCode.set(payload.code, payload.roomId);

    if (match.phase.kind === 'finished') {
      this.events.publish(
        matchFinishedEvent({
          roomId: payload.roomId,
          winnerId: match.phase.winnerId,
        }),
      );
    }

    this.events.publish(bluffUpdatedEvent({ code: payload.code }));
  }

  private apply(
    code: string,
    move: (table: Table) => ReturnType<typeof play>,
  ): MoveResponse {
    const table = this.tableFor(code);

    if (!table) {
      return { ok: false, message: 'This hand has not started.' };
    }

    const result = move(table);

    if (!result.ok) {
      return { ok: false, message: rejectionMessage(result.reason) };
    }

    table.match = result.match;

    if (result.match.phase.kind === 'finished') {
      this.events.publish(
        matchFinishedEvent({
          roomId: table.roomId,
          winnerId: result.match.phase.winnerId,
        }),
      );
    }

    this.events.publish(bluffUpdatedEvent({ code: table.code }));

    return { ok: true };
  }

  private tableFor(code: string): Table | undefined {
    const roomId = this.roomByCode.get(code.trim().toUpperCase());

    return roomId ? this.tables.get(roomId) : undefined;
  }
}

function shuffleSecure(cards: readonly Card[]): Card[] {
  const next = [...cards];

  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    const current = next[index];
    const swap = next[swapIndex];

    if (current && swap) {
      next[index] = swap;
      next[swapIndex] = current;
    }
  }

  return next;
}
