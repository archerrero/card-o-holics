import { randomInt, randomUUID } from 'node:crypto';
import { Injectable, Optional, type OnModuleInit } from '@nestjs/common';
import {
  BOT_REMOVED,
  EventBus,
  MATCH_FINISHED,
  SEAT_REQUESTED,
  roomStartedEvent,
  type BotRemovedPayload,
  type MatchFinishedPayload,
  type SeatRequestedPayload,
} from '../../../infrastructure/events/index.js';
import {
  gameRules,
  isPlayableGame,
  playableGameId,
  seatCountMessage,
  startMessage,
  type PlayableGameId,
} from './playable-game.js';
import {
  SavedRoomsRepository,
  type SavedTable,
} from './saved-rooms.repository.js';

export type RoomPlayer = {
  userId: string;
  nickname: string;
  seat: number;
  botUrl: string | null;
};

export type RoomStatus = 'waiting' | 'playing' | 'between-hands' | 'closed';

export type Room = {
  id: string;
  code: string;
  name: string;
  gameId: PlayableGameId;
  hostId: string;
  status: RoomStatus;
  leaderId: string | null;
  lastWinnerId: string | null;
  cardsEach: number;
  seatCount: number;
  listed: boolean;
  /** Stable table the owner can open again. */
  saved: boolean;
  players: RoomPlayer[];
};

export type RoomOptions = {
  seatCount?: number | null;
  listed?: boolean | null;
  permanent?: boolean | null;
};

export type RoomSettings = {
  name: string;
  seatCount: number;
  listed: boolean;
};

export type RoomUser = {
  id: string;
  nickname: string;
  botUrl?: string | null;
};

export class RoomError extends Error {
  constructor(
    readonly kind: 'invalid' | 'missing' | 'forbidden',
    message: string,
  ) {
    super(message);
  }
}

type RoomRandom = {
  code: () => string;
  leader: (playerIds: readonly string[]) => string;
};

const codeAlphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

@Injectable()
export class RoomsService implements OnModuleInit {
  private readonly rooms = new Map<string, Room>();
  private readonly byCode = new Map<string, string>();
  private random: RoomRandom = defaultRandom;

  constructor(
    private readonly events: EventBus,
    @Optional() private readonly savedRooms?: SavedRoomsRepository,
  ) {}

  /** Tests pin the code and the randomized leader. */
  useRandom(random: RoomRandom): void {
    this.random = random;
  }

  async onModuleInit(): Promise<void> {
    this.events.subscribe<MatchFinishedPayload>(MATCH_FINISHED, (event) => {
      this.finishHand(event.payload.roomId, event.payload.winnerId);
    });
    this.events.subscribe<SeatRequestedPayload>(SEAT_REQUESTED, (event) => {
      this.seatRequested(event.payload);
    });
    this.events.subscribe<BotRemovedPayload>(BOT_REMOVED, (event) => {
      this.botRemoved(event.payload);
    });

    if (!this.savedRooms) {
      return;
    }

    const tables = await this.savedRooms.list();

    for (const table of tables) {
      this.restore(table);
    }
  }

  create(
    user: RoomUser,
    name: string,
    gameId: string,
    options: RoomOptions = {},
  ): Room {
    if (!isPlayableGame(gameId)) {
      throw new RoomError('invalid', 'That game is not open yet.');
    }

    const id = randomUUID();
    const room: Room = {
      id,
      code: this.freshCode(),
      name: requireName(name),
      gameId,
      hostId: user.id,
      status: 'waiting',
      leaderId: null,
      lastWinnerId: null,
      cardsEach: 4,
      seatCount: readSeatCount(gameId, options.seatCount),
      listed: options.listed ?? true,
      saved: options.permanent === true,
      players: [seat(user, 0)],
    };

    this.rooms.set(room.id, room);
    this.byCode.set(room.code, room.id);

    return room;
  }

  find(code: string): Room | null {
    return this.roomByCode(code) ?? null;
  }

  /** Listed tables, plus any room the viewer is already sitting in. Newest first. */
  visibleTo(userId: string | null): Room[] {
    return [...this.rooms.values()]
      .filter((room) => {
        if (room.status === 'closed') {
          return false;
        }

        if (room.listed) {
          return true;
        }

        if (!userId) {
          return false;
        }

        return room.players.some((player) => player.userId === userId);
      })
      .reverse();
  }

  update(userId: string, code: string, settings: RoomSettings): Room {
    const room = this.requireHost(userId, code);

    if (room.status === 'playing') {
      throw new RoomError('invalid', 'The hand is in progress.');
    }

    const seatCount = readSeatCount(room.gameId, settings.seatCount);

    if (seatCount < room.players.length) {
      throw new RoomError(
        'invalid',
        'This table already has more players than that.',
      );
    }

    room.name = requireName(settings.name);
    room.seatCount = seatCount;
    room.listed = settings.listed;

    return room;
  }

  savedFor(userId: string, friendIds: readonly string[]): Room[] {
    const friends = new Set(friendIds);

    return [...this.rooms.values()]
      .filter(
        (room) =>
          room.saved &&
          (room.hostId === userId || friends.has(room.hostId)),
      )
      .reverse();
  }

  openSaved(user: RoomUser, id: string): Room {
    const room = this.rooms.get(id);

    if (!room?.saved) {
      throw new RoomError('missing', 'No saved table uses that id.');
    }

    if (room.hostId !== user.id) {
      throw new RoomError('forbidden', 'Only the owner can open that table.');
    }

    if (room.status === 'closed') {
      room.status = 'waiting';
      room.leaderId = null;
      room.lastWinnerId = null;
      room.players = [seat(user, 0)];
      return room;
    }

    return this.join(user, room.code);
  }

  async remember(room: Room): Promise<void> {
    if (!room.saved || !this.savedRooms) {
      return;
    }

    await this.savedRooms.save({
      id: room.id,
      ownerId: room.hostId,
      name: room.name,
      code: room.code,
      gameId: room.gameId,
      seatCount: room.seatCount,
      listed: room.listed,
    });
  }

  join(user: RoomUser, code: string): Room {
    const room = this.require(code);
    const existing = room.players.find((player) => player.userId === user.id);

    if (existing) {
      return room;
    }

    if (room.status === 'closed') {
      throw new RoomError('invalid', "The host hasn't opened this table.");
    }

    if (room.players.length >= room.seatCount) {
      throw new RoomError('invalid', 'This table is full.');
    }

    const seatNumber =
      room.players.reduce((highest, player) => Math.max(highest, player.seat), -1) +
      1;

    room.players = [...room.players, seat(user, seatNumber)];

    return room;
  }

  leave(userId: string, code: string): void {
    const room = this.require(code);
    const player = room.players.find((candidate) => candidate.userId === userId);

    if (!player) {
      throw new RoomError('invalid', 'You are not in this room.');
    }

    if (room.status === 'playing') {
      throw new RoomError('invalid', 'The hand is in progress.');
    }

    if (room.hostId === userId) {
      this.closeOrDelete(room);
      return;
    }

    room.players = room.players.filter((candidate) => candidate.userId !== userId);

    if (room.leaderId === userId) {
      room.leaderId = null;
    }

    if (room.lastWinnerId === userId) {
      room.lastWinnerId = null;
    }

    if (room.players.length === 0) {
      this.closeOrDelete(room);
    }
  }

  randomizeLeader(userId: string, code: string): Room {
    const room = this.requireHost(userId, code);
    this.requireOpen(room);
    room.leaderId = this.random.leader(room.players.map((player) => player.userId));

    return room;
  }

  start(
    userId: string,
    code: string,
    leaderId: string,
    cardsEach?: number | null,
  ): Room {
    const room = this.requireHost(userId, code);
    this.requireOpen(room);

    if (
      room.players.length < gameRules[room.gameId].min ||
      room.players.length > gameRules[room.gameId].max
    ) {
      throw new RoomError('invalid', startMessage(room.gameId));
    }

    const leader = room.players.find((player) => player.userId === leaderId);

    if (!leader) {
      throw new RoomError('invalid', 'Choose a seated player to lead.');
    }

    if (room.gameId === 'books') {
      room.cardsEach = readCardsEach(cardsEach ?? room.cardsEach, room.players.length);
    }

    room.leaderId = leader.userId;
    room.status = 'playing';
    this.events.publish(
      roomStartedEvent({
        roomId: room.id,
        code: room.code,
        gameId: room.gameId,
        leaderId: leader.userId,
        cardsEach: room.cardsEach,
        players: room.players.map((player) => ({
          userId: player.userId,
          nickname: player.nickname,
          seat: player.seat,
          botUrl: player.botUrl,
        })),
      }),
    );

    return room;
  }

  private botRemoved(payload: BotRemovedPayload): void {
    const seated = [...this.rooms.values()].filter((room) =>
      room.players.some(
        (player) => player.userId === payload.userId && player.botUrl,
      ),
    );

    if (seated.some((room) => room.status === 'playing')) {
      payload.error = 'Wait until the hand ends.';
      return;
    }

    for (const room of seated) {
      room.players = room.players.filter(
        (player) => player.userId !== payload.userId,
      );

      if (room.leaderId === payload.userId) {
        room.leaderId = null;
      }

      if (room.lastWinnerId === payload.userId) {
        room.lastWinnerId = null;
      }
    }
  }

  private seatRequested(payload: SeatRequestedPayload): void {
    try {
      const room = this.require(payload.code);
      const host = room.players.find((player) => player.userId === payload.hostId);

      if (!host) {
        payload.error = 'Sit down before you add a player.';
        return;
      }

      if (payload.botUrl && !botTable(room.gameId)) {
        payload.error = 'AI players can join Bluff and Books for now.';
        return;
      }

      this.join(
        { ...payload.player, botUrl: payload.botUrl },
        payload.code,
      );

      if (!payload.botUrl) {
        payload.notice = `${payload.hostNickname} added you to ${room.name}.`;
      }
    } catch (error: unknown) {
      payload.error =
        error instanceof RoomError
          ? error.message
          : 'Could not add that player.';
    }
  }

  private finishHand(roomId: string, winnerId: string): void {
    const room = this.rooms.get(roomId);

    if (!room || room.status !== 'playing') {
      return;
    }

    const winner = room.players.find((player) => player.userId === winnerId);

    room.status = 'between-hands';
    room.lastWinnerId = winner?.userId ?? null;
    room.leaderId = winner?.userId ?? null;
  }

  private require(code: string): Room {
    const room = this.roomByCode(code);

    if (!room) {
      throw new RoomError('missing', 'No room uses that code.');
    }

    return room;
  }

  private requireHost(userId: string, code: string): Room {
    const room = this.require(code);

    if (room.hostId !== userId) {
      throw new RoomError('forbidden', 'Only the host can do that.');
    }

    return room;
  }

  private requireOpen(room: Room): void {
    if (room.status === 'playing') {
      throw new RoomError('invalid', 'This hand has already started.');
    }

    if (room.status === 'closed') {
      throw new RoomError('invalid', 'Open the table before starting.');
    }
  }

  private closeOrDelete(room: Room): void {
    if (!room.saved) {
      this.delete(room);
      return;
    }

    room.players = [];
    room.status = 'closed';
    room.leaderId = null;
    room.lastWinnerId = null;
  }

  private restore(table: SavedTable): void {
    if (this.byCode.has(table.code) || this.rooms.has(table.id)) {
      return;
    }

    const room: Room = {
      id: table.id,
      code: table.code,
      name: table.name,
      gameId: playableGameId(table.gameId),
      hostId: table.ownerId,
      status: 'closed',
      leaderId: null,
      lastWinnerId: null,
      cardsEach: 4,
      seatCount: table.seatCount,
      listed: table.listed,
      saved: true,
      players: [],
    };

    this.rooms.set(room.id, room);
    this.byCode.set(room.code, room.id);
  }

  private roomByCode(code: string): Room | undefined {
    const id = this.byCode.get(normalizeCode(code));

    return id ? this.rooms.get(id) : undefined;
  }

  private freshCode(): string {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const code = this.random.code();

      if (!this.byCode.has(code)) {
        return code;
      }
    }

    throw new RoomError('invalid', 'Could not open a room. Try again.');
  }

  private delete(room: Room): void {
    this.rooms.delete(room.id);
    this.byCode.delete(room.code);
  }
}

function botTable(gameId: string): boolean {
  return gameId === 'bluff' || gameId === 'books';
}

function seat(user: RoomUser, seatNumber: number): RoomPlayer {
  return {
    userId: user.id,
    nickname: user.nickname,
    seat: seatNumber,
    botUrl: user.botUrl ?? null,
  };
}

function requireName(name: string): string {
  const cleaned = name.trim().replace(/\s+/g, ' ');

  if (cleaned.length < 2) {
    throw new RoomError(
      'invalid',
      'Give the room a name of at least 2 characters.',
    );
  }

  if (cleaned.length > 40) {
    throw new RoomError('invalid', 'Keep the room name under 40 characters.');
  }

  return cleaned;
}

function readSeatCount(
  gameId: PlayableGameId,
  value: number | null | undefined,
): number {
  const rules = gameRules[gameId];

  if (value === undefined || value === null) {
    return rules.opening;
  }

  if (!Number.isInteger(value) || value < rules.min || value > rules.max) {
    throw new RoomError('invalid', seatCountMessage(gameId));
  }

  return value;
}

function readCardsEach(value: number, playerCount: number): number {
  if (!Number.isInteger(value) || value < 1 || value > 7) {
    throw new RoomError('invalid', 'Deal 1 to 7 cards each.');
  }

  if (value * playerCount > 52) {
    throw new RoomError('invalid', 'The deck cannot cover that many cards.');
  }

  return value;
}

function normalizeCode(code: string): string {
  return code.trim().toUpperCase();
}

const defaultRandom: RoomRandom = {
  code: () => {
    let code = '';

    for (let index = 0; index < 6; index += 1) {
      code += codeAlphabet[randomInt(codeAlphabet.length)] ?? 'A';
    }

    return code;
  },
  leader: (playerIds) => {
    const id = playerIds[randomInt(playerIds.length)];

    if (!id) {
      throw new RoomError('invalid', 'Seat a player before choosing a leader.');
    }

    return id;
  },
};
