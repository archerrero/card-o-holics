import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  BOOKS_UPDATED,
  EventBus,
  type BooksUpdatedPayload,
} from '../../../infrastructure/events/index.js';
import { suits, type Card } from '../cards/deck.js';
import type { BooksView } from '../books/view.js';
import { BooksService } from './books.service.js';

const stepCap = 24;

export type BooksAction =
  | { action: 'ask'; targetId: string; rank: string }
  | { action: 'guess'; count: 1 | 2 | 3 }
  | { action: 'name'; suits: string[] };

@Injectable()
export class BooksBots implements OnModuleInit {
  private readonly tails = new Map<string, Promise<void>>();
  private readonly steps = new Map<string, number>();
  private readonly turnOf = new Map<string, string>();

  constructor(
    private readonly books: BooksService,
    private readonly events: EventBus,
  ) {}

  onModuleInit(): void {
    this.events.subscribe<BooksUpdatedPayload>(BOOKS_UPDATED, (event) => {
      this.enqueue(event.payload.code);
    });
  }

  private enqueue(code: string): void {
    const previous = this.tails.get(code) ?? Promise.resolve();
    const next = previous.then(
      () => this.step(code),
      () => this.step(code),
    );
    this.tails.set(
      code,
      next.catch((error: unknown) => {
        console.error(error);
      }),
    );
  }

  private step(code: string): void {
    const turn = this.books.currentBot(code);

    if (!turn) {
      this.steps.delete(code);
      this.turnOf.delete(code);
      return;
    }

    const playerId = turn.you.id;

    if (this.turnOf.get(code) !== playerId) {
      this.turnOf.set(code, playerId);
      this.steps.set(code, 0);
    }

    const taken = (this.steps.get(code) ?? 0) + 1;
    this.steps.set(code, taken);

    if (taken > stepCap) {
      return;
    }

    this.accept(code, playerId, botMove(turn));
  }

  private accept(
    code: string,
    playerId: string,
    move: BooksAction | null,
  ): void {
    if (!move) {
      return;
    }

    if (move.action === 'ask') {
      this.books.ask(code, playerId, move.targetId, move.rank);
      return;
    }

    if (move.action === 'guess') {
      this.books.guess(code, playerId, move.count);
      return;
    }

    this.books.name(code, playerId, move.suits);
  }
}

export function botMove(view: BooksView): BooksAction | null {
  if (view.canAsk) {
    const rank = fullestRank(view.you.hand);
    const targetId = fullestOpponent(view);

    if (!rank || !targetId) {
      return null;
    }

    return { action: 'ask', targetId, rank };
  }

  if (view.canGuess) {
    return { action: 'guess', count: 1 };
  }

  if (view.canName && view.ask?.step === 'suits') {
    return {
      action: 'name',
      suits: unseenSuits(view.you.hand, view.ask.rank, view.ask.count),
    };
  }

  return null;
}

function fullestRank(hand: readonly Card[]): string | null {
  const counts = new Map<string, number>();

  for (const card of hand) {
    counts.set(card.rank, (counts.get(card.rank) ?? 0) + 1);
  }

  let rank: string | null = null;
  let count = 0;

  for (const card of hand) {
    const held = counts.get(card.rank) ?? 0;

    if (held > count) {
      rank = card.rank;
      count = held;
    }
  }

  return rank;
}

function fullestOpponent(view: BooksView): string | null {
  const others = view.players
    .filter((player) => player.id !== view.you.id && player.cardCount > 0)
    .sort(
      (left, right) => right.cardCount - left.cardCount || left.seat - right.seat,
    );

  return others[0]?.id ?? null;
}

function unseenSuits(hand: readonly Card[], rank: string, count: number): string[] {
  const held = new Set(
    hand.filter((card) => card.rank === rank).map((card) => card.suit),
  );

  return suits.filter((suit) => !held.has(suit)).slice(0, count);
}
