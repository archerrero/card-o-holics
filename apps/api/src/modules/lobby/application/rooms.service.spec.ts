import type { DomainEvent } from '../../../infrastructure/events/domain-event.js';
import { EventBus } from '../../../infrastructure/events/event-bus.js';
import { botRemovedEvent } from '../../../infrastructure/events/bot-removed.event.js';
import { matchFinishedEvent } from '../../../infrastructure/events/match-finished.event.js';
import { seatRequestedEvent } from '../../../infrastructure/events/seat-requested.event.js';
import { ROOM_STARTED } from '../../../infrastructure/events/room-started.event.js';
import {
  RoomError,
  RoomsService,
  type RoomUser,
} from './rooms.service.js';

class FakeBus extends EventBus {
  readonly published: DomainEvent<unknown>[] = [];
  private readonly handlers = new Map<
    string,
    Array<(event: DomainEvent<unknown>) => void>
  >();

  publish<TPayload>(event: DomainEvent<TPayload>): void {
    this.published.push(event);
    const handlers = this.handlers.get(event.name) ?? [];

    for (const handler of handlers) {
      handler(event);
    }
  }

  subscribe<TPayload>(
    name: string,
    handler: (event: DomainEvent<TPayload>) => void,
  ): void {
    const handlers = this.handlers.get(name) ?? [];
    handlers.push(handler as (event: DomainEvent<unknown>) => void);
    this.handlers.set(name, handlers);
  }
}

const ada: RoomUser = { id: 'ada', nickname: 'Ada' };
const grace: RoomUser = { id: 'grace', nickname: 'Grace' };

function service(leader: (ids: readonly string[]) => string = (ids) => ids[0] ?? '') {
  const bus = new FakeBus();
  let remaining = 1;
  const rooms = new RoomsService(bus);
  rooms.useRandom({
    code: () => `CODE0${remaining++}`,
    leader,
  });
  rooms.onModuleInit();

  return { bus, rooms };
}

describe('RoomsService', () => {
  it('opens a bluff room and seats the host', () => {
    const { rooms } = service();
    const room = rooms.create(ada, '  Friday   table ', 'bluff');

    expect(room.name).toBe('Friday table');
    expect(room.code).toBe('CODE01');
    expect(room.players).toEqual([
      { userId: 'ada', nickname: 'Ada', seat: 0, botUrl: null },
    ]);
    expect(room.seatCount).toBe(6);
    expect(room.listed).toBe(true);
    expect(rooms.find('code01')).toBe(room);
    expect(() => rooms.create(ada, 'Nope', 'rummy')).toThrow(RoomError);
  });

  it('opens hearts for four players and publishes the game', () => {
    const { bus, rooms } = service();
    const room = rooms.create(ada, 'Hearts', 'hearts');

    expect(room).toMatchObject({ gameId: 'hearts', seatCount: 4 });
    expect(() => rooms.create(ada, 'Wide', 'hearts', { seatCount: 5 })).toThrow(
      /4 seats/,
    );
    rooms.join(grace, room.code);
    rooms.join({ id: 'lin', nickname: 'Lin' }, room.code);
    expect(() => rooms.start(ada.id, room.code, 'ada')).toThrow(/4 players/);
    rooms.join({ id: 'noa', nickname: 'Noa' }, room.code);

    const started = rooms.start(ada.id, room.code, 'ada');

    expect(started.status).toBe('playing');
    expect(bus.published.at(-1)).toMatchObject({
      name: ROOM_STARTED,
      payload: { gameId: 'hearts', leaderId: 'ada' },
    });
  });

  it('lets a player sit during a hand, and lets the host pick or randomize the leader', () => {
    const { bus, rooms } = service((ids) => ids[1] ?? '');
    const room = rooms.create(ada, 'Kitchen', 'bluff');

    expect(rooms.join(grace, room.code).players).toHaveLength(2);
    expect(rooms.join(grace, room.code).players).toHaveLength(2);
    expect(rooms.randomizeLeader(ada.id, room.code).leaderId).toBe('grace');

    const started = rooms.start(ada.id, room.code, 'ada');

    expect(started.status).toBe('playing');
    expect(started.leaderId).toBe('ada');
    expect(bus.published[0]).toMatchObject({
      name: ROOM_STARTED,
      payload: { leaderId: 'ada', code: room.code },
    });
    expect(rooms.join({ id: 'lin', nickname: 'Lin' }, room.code).players).toHaveLength(
      3,
    );
    expect(() => rooms.start(grace.id, room.code, 'ada')).toThrow(/host/);
  });

  it('deals the chosen number of cards when Books starts', () => {
    const { bus, rooms } = service();
    const room = rooms.create(ada, 'Books', 'books');

    expect(room.cardsEach).toBe(4);
    rooms.join(grace, room.code);
    expect(() => rooms.start(ada.id, room.code, 'ada', 0)).toThrow(/1 to 7/);
    expect(() => rooms.start(ada.id, room.code, 'ada', 8)).toThrow(/1 to 7/);

    const started = rooms.start(ada.id, room.code, 'ada', 5);

    expect(started.cardsEach).toBe(5);
    expect(bus.published.at(-1)).toMatchObject({
      name: ROOM_STARTED,
      payload: { gameId: 'books', cardsEach: 5, leaderId: 'ada' },
    });
  });

  it('puts the winner first for the next hand', () => {
    const { bus, rooms } = service();
    const room = rooms.create(ada, 'Kitchen', 'bluff');
    rooms.join(grace, room.code);
    rooms.start(ada.id, room.code, 'grace');
    bus.publish(matchFinishedEvent({ roomId: room.id, winnerId: 'grace' }));

    const next = rooms.find(room.code);

    expect(next?.status).toBe('between-hands');
    expect(next?.lastWinnerId).toBe('grace');
    expect(next?.leaderId).toBe('grace');
  });

  it('lists public rooms and any table you are already in', () => {
    const { rooms } = service();
    const listed = rooms.create(ada, 'Kitchen', 'bluff');
    const hidden = rooms.create(grace, 'Den', 'bluff', {
      listed: false,
      seatCount: 4,
    });

    expect(rooms.visibleTo(null).map((room) => room.id)).toEqual([listed.id]);
    expect(rooms.visibleTo(ada.id).map((room) => room.name)).toEqual([
      'Kitchen',
    ]);
    expect(rooms.visibleTo(grace.id).map((room) => room.name)).toEqual([
      'Den',
      'Kitchen',
    ]);
    expect(hidden.seatCount).toBe(4);
    expect(hidden.listed).toBe(false);
  });

  it('lets the host change seats, the name, and the listing before a hand', () => {
    const { rooms } = service();
    const room = rooms.create(ada, 'Kitchen', 'bluff', { seatCount: 4 });
    rooms.join(grace, room.code);

    const updated = rooms.update(ada.id, room.code, {
      name: '  Late   kitchen ',
      seatCount: 3,
      listed: false,
    });

    expect(updated).toMatchObject({
      name: 'Late kitchen',
      seatCount: 3,
      listed: false,
    });
    expect(rooms.visibleTo(null)).toEqual([]);
    expect(() =>
      rooms.update(grace.id, room.code, {
        name: 'Nope',
        seatCount: 4,
        listed: true,
      }),
    ).toThrow(/host/);
    rooms.join({ id: 'lin', nickname: 'Lin' }, room.code);

    expect(() =>
      rooms.update(ada.id, room.code, {
        name: 'Kitchen',
        seatCount: 2,
        listed: true,
      }),
    ).toThrow(/more players/);
    expect(() =>
      rooms.update(ada.id, room.code, {
        name: 'Kitchen',
        seatCount: 1,
        listed: true,
      }),
    ).toThrow(/2 and 6/);
    expect(() => rooms.join({ id: 'noa', nickname: 'Noa' }, room.code)).toThrow(
      /full/,
    );
  });

  it('keeps settings locked while a hand is in progress', () => {
    const { rooms } = service();
    const room = rooms.create(ada, 'Kitchen', 'bluff');
    rooms.join(grace, room.code);
    rooms.start(ada.id, room.code, 'ada');

    expect(() =>
      rooms.update(ada.id, room.code, {
        name: 'Later',
        seatCount: 6,
        listed: true,
      }),
    ).toThrow(/in progress/);
  });

  it('keeps a saved table and lets the owner open it again', () => {
    const { rooms } = service();
    const room = rooms.create(ada, 'Kitchen', 'bluff', { permanent: true });
    rooms.join(grace, room.code);
    rooms.leave(ada.id, room.code);

    expect(rooms.find(room.code)).toMatchObject({
      status: 'closed',
      players: [],
      saved: true,
      code: room.code,
    });
    expect(() => rooms.join(grace, room.code)).toThrow(/hasn't opened/);

    const opened = rooms.openSaved(ada, room.id);

    expect(opened.status).toBe('waiting');
    expect(opened.code).toBe(room.code);
    expect(opened.players.map((player) => player.userId)).toEqual(['ada']);
    expect(rooms.savedFor('grace', ['ada']).map((item) => item.id)).toEqual([
      room.id,
    ]);
  });

  it('seats an AI player at a Bluff or Books table', () => {
    const { bus, rooms } = service();
    const bluff = rooms.create(ada, 'Kitchen', 'bluff');
    const books = rooms.create(ada, 'Books', 'books');
    const hearts = rooms.create(ada, 'Hearts', 'hearts');
    const bluffSeat = seatRequestedEvent({
      hostId: ada.id,
      hostNickname: ada.nickname,
      code: bluff.code,
      player: { id: 'bot', nickname: 'Hal' },
      botUrl: 'https://bot.example/move',
      error: null,
      notice: null,
    });

    bus.publish(bluffSeat);

    expect(bluffSeat.payload.error).toBeNull();
    expect(rooms.find(bluff.code)?.players.at(-1)).toMatchObject({
      userId: 'bot',
      nickname: 'Hal',
      botUrl: 'https://bot.example/move',
    });

    const booksSeat = seatRequestedEvent({
      hostId: ada.id,
      hostNickname: ada.nickname,
      code: books.code,
      player: { id: 'bot', nickname: 'Hal' },
      botUrl: 'https://bot.example/move',
      error: null,
      notice: null,
    });

    bus.publish(booksSeat);

    expect(booksSeat.payload.error).toBeNull();
    expect(rooms.find(books.code)?.players.at(-1)).toMatchObject({
      userId: 'bot',
      botUrl: 'https://bot.example/move',
    });

    const heartsSeat = seatRequestedEvent({
      hostId: ada.id,
      hostNickname: ada.nickname,
      code: hearts.code,
      player: { id: 'bot', nickname: 'Hal' },
      botUrl: 'https://bot.example/move',
      error: null,
      notice: null,
    });

    bus.publish(heartsSeat);

    expect(heartsSeat.payload.error).toMatch(/Bluff/);
    expect(rooms.find(hearts.code)?.players).toHaveLength(1);
  });

  it('drops an AI player, and keeps them while a hand is going', () => {
    const { bus, rooms } = service();
    const room = rooms.create(ada, 'Kitchen', 'bluff');
    const seat = {
      hostId: ada.id,
      hostNickname: ada.nickname,
      code: room.code,
      player: { id: 'bot', nickname: 'Hal' },
      botUrl: 'https://bot.example/move',
      error: null,
      notice: null,
    };

    bus.publish(seatRequestedEvent(seat));

    const removed = botRemovedEvent({ userId: 'bot', error: null });
    bus.publish(removed);

    expect(removed.payload.error).toBeNull();
    expect(rooms.find(room.code)?.players).toHaveLength(1);

    bus.publish(seatRequestedEvent({ ...seat, error: null, notice: null }));
    rooms.start(ada.id, room.code, ada.id);

    const blocked = botRemovedEvent({ userId: 'bot', error: null });
    bus.publish(blocked);

    expect(blocked.payload.error).toMatch(/hand ends/);
    expect(rooms.find(room.code)?.players.map((player) => player.userId)).toEqual([
      'ada',
      'bot',
    ]);
  });

  it('closes the room when the host leaves before a hand', () => {
    const { rooms } = service();
    const room = rooms.create(ada, 'Kitchen', 'bluff');
    rooms.join(grace, room.code);
    rooms.leave(ada.id, room.code);

    expect(rooms.find(room.code)).toBeNull();
  });
});
