import {
  EventBus,
  matchFinishedEvent,
  type RoomStartedPayload,
} from '../../../infrastructure/events/index.js';

export type MoveResponse = { ok: true } | { ok: false; message: string };

type Table<T> = {
  roomId: string;
  code: string;
  match: T;
};

export class MatchTables<T> {
  private readonly tables = new Map<string, Table<T>>();
  private readonly roomByCode = new Map<string, string>();

  constructor(
    private readonly events: EventBus,
    private readonly winnerOf: (match: T) => string | null,
  ) {}

  open(payload: RoomStartedPayload, match: T): void {
    const table = { roomId: payload.roomId, code: payload.code, match };
    this.tables.set(payload.roomId, table);
    this.roomByCode.set(payload.code, payload.roomId);
    this.finishIfNeeded(table);
  }

  match(code: string): T | undefined {
    return this.tableFor(code)?.match;
  }

  update(code: string, match: T): void {
    const table = this.tableFor(code);

    if (!table) {
      return;
    }

    table.match = match;
    this.finishIfNeeded(table);
  }

  private finishIfNeeded(table: Table<T>): void {
    const winnerId = this.winnerOf(table.match);

    if (!winnerId) {
      return;
    }

    this.events.publish(
      matchFinishedEvent({ roomId: table.roomId, winnerId }),
    );
  }

  private tableFor(code: string): Table<T> | undefined {
    const roomId = this.roomByCode.get(code.trim().toUpperCase());

    return roomId ? this.tables.get(roomId) : undefined;
  }
}

export function applyMove<T, Reason extends string>(
  tables: MatchTables<T>,
  code: string,
  move: (match: T) => { ok: true; match: T } | { ok: false; reason: Reason },
  message: (reason: Reason) => string,
): MoveResponse {
  const match = tables.match(code);

  if (!match) {
    return { ok: false, message: 'This hand has not started.' };
  }

  const result = move(match);

  if (!result.ok) {
    return { ok: false, message: message(result.reason) };
  }

  tables.update(code, result.match);

  return { ok: true };
}
