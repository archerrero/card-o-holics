import type { DomainEvent } from '../../../infrastructure/events/domain-event.js';
import { EventBus } from '../../../infrastructure/events/event-bus.js';
import { roomStartedEvent } from '../../../infrastructure/events/room-started.event.js';
import type { Card, Rank, Suit } from '../cards/deck.js';
import { ask, createMatch, guessCount, nameSuits } from '../books/match.js';
import { viewFor } from '../books/view.js';
import { BooksBots, botMove } from './books-bots.js';
import { BooksService } from './books.service.js';

function card(suit: Suit, rank: Rank): Card {
  return { id: `${suit}-${rank}`, suit, rank };
}

class FakeBus extends EventBus {
  private readonly handlers = new Map<
    string,
    Array<(event: DomainEvent<unknown>) => void>
  >();

  publish<TPayload>(event: DomainEvent<TPayload>): void {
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

async function flush(times: number): Promise<void> {
  for (let step = 0; step < times; step += 1) {
    await Promise.resolve();
  }
}

describe('botMove', () => {
  it('asks the fuller opponent for the rank it holds most', () => {
    const match = createMatch({
      players: [
        { id: 'hal', nickname: 'Hal', seat: 0 },
        { id: 'ada', nickname: 'Ada', seat: 1 },
        { id: 'grace', nickname: 'Grace', seat: 2 },
      ],
      leaderId: 'hal',
      hands: [
        [card('hearts', 'K'), card('spades', 'K'), card('diamonds', '2')],
        [card('clubs', '7')],
        [card('hearts', '7'), card('spades', '7'), card('diamonds', '9')],
      ],
      stock: [card('clubs', '3')],
    });
    const view = viewFor(match, 'hal');
    const move = view ? botMove(view) : null;

    expect(move).toEqual({ action: 'ask', targetId: 'grace', rank: 'K' });

    if (move?.action !== 'ask') {
      return;
    }

    expect(ask(match, 'hal', move.targetId, move.rank).ok).toBe(true);
  });

  it('guesses one, then names suits it does not hold', () => {
    let match = createMatch({
      players: [
        { id: 'hal', nickname: 'Hal', seat: 0 },
        { id: 'ada', nickname: 'Ada', seat: 1 },
      ],
      leaderId: 'hal',
      hands: [
        [card('hearts', 'K'), card('spades', 'K')],
        [card('clubs', 'K')],
      ],
      stock: [card('diamonds', '4')],
    });
    const asking = viewFor(match, 'hal');
    const askMove = asking ? botMove(asking) : null;

    expect(askMove).toEqual({ action: 'ask', targetId: 'ada', rank: 'K' });

    if (askMove?.action !== 'ask') {
      return;
    }

    const asked = ask(match, 'hal', askMove.targetId, askMove.rank);

    if (!asked.ok) {
      throw new Error('expected the ask to open');
    }

    match = asked.match;
    const counting = viewFor(match, 'hal');
    const guess = counting ? botMove(counting) : null;

    expect(guess).toEqual({ action: 'guess', count: 1 });

    if (guess?.action !== 'guess') {
      return;
    }

    const counted = guessCount(match, 'hal', guess.count);

    if (!counted.ok) {
      throw new Error('expected the count to match');
    }

    match = counted.match;
    const naming = viewFor(match, 'hal');
    const named = naming ? botMove(naming) : null;

    expect(named).toEqual({ action: 'name', suits: ['clubs'] });

    if (named?.action !== 'name') {
      return;
    }

    expect(nameSuits(match, 'hal', named.suits).ok).toBe(true);
  });
});

describe('BooksBots', () => {
  it('plays when an AI player leads a Books hand', async () => {
    const bus = new FakeBus();
    const books = new BooksService(bus);
    const bots = new BooksBots(books, bus);
    books.onModuleInit();
    bots.onModuleInit();

    bus.publish(
      roomStartedEvent({
        roomId: 'room-1',
        code: 'table',
        gameId: 'books',
        leaderId: 'hal',
        cardsEach: 4,
        players: [
          { userId: 'ada', nickname: 'Ada', seat: 0, botUrl: null },
          {
            userId: 'hal',
            nickname: 'Hal',
            seat: 1,
            botUrl: 'https://bot.example/move',
          },
        ],
      }),
    );

    const opening = books.view('TABLE', 'ada');
    const turn = books.currentBot('TABLE');

    if (!turn || !opening || opening.phase === 'finished') {
      expect(turn).toBeNull();
      return;
    }

    expect(turn.you.id).toBe('hal');
    await flush(40);

    expect(books.view('TABLE', 'ada')).not.toEqual(opening);
  });

  it('stays quiet when a person leads', () => {
    const bus = new FakeBus();
    const books = new BooksService(bus);
    books.onModuleInit();

    bus.publish(
      roomStartedEvent({
        roomId: 'room-1',
        code: 'TABLE',
        gameId: 'books',
        leaderId: 'ada',
        cardsEach: 4,
        players: [
          { userId: 'ada', nickname: 'Ada', seat: 0, botUrl: null },
          {
            userId: 'hal',
            nickname: 'Hal',
            seat: 1,
            botUrl: 'https://bot.example/move',
          },
        ],
      }),
    );

    expect(books.currentBot('TABLE')).toBeNull();
  });
});
