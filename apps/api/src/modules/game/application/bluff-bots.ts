import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  BLUFF_UPDATED,
  EventBus,
  type BluffUpdatedPayload,
} from '../../../infrastructure/events/index.js';
import type { BotAction } from '../bluff/match.js';
import { briefingFor } from '../bluff/prompt.js';
import type { BluffView } from '../bluff/view.js';
import { MatchesService } from './matches.service.js';

const stepCap = 12;

@Injectable()
export class BluffBots implements OnModuleInit {
  private readonly tails = new Map<string, Promise<void>>();
  private readonly steps = new Map<string, number>();

  constructor(
    private readonly matches: MatchesService,
    private readonly events: EventBus,
  ) {}

  onModuleInit(): void {
    this.events.subscribe<BluffUpdatedPayload>(BLUFF_UPDATED, (event) => {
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
    const turn = this.matches.currentBot(code);

    if (!turn) {
      this.steps.delete(code);
      return;
    }

    const taken = (this.steps.get(code) ?? 0) + 1;
    this.steps.set(code, taken);
    const playerId = turn.view.you.id;

    const move =
      taken > stepCap ? this.matches.fallbackAction(code) : botMove(turn.view);
    const rejected = this.accept(code, playerId, move);

    if (rejected !== null) {
      this.accept(code, playerId, this.matches.fallbackAction(code));
    }
  }

  private accept(
    code: string,
    playerId: string,
    move: BotAction | null,
  ): string | null {
    if (!move) {
      return 'There is no legal move.';
    }

    const result =
      move.action === 'play'
        ? this.matches.play(code, playerId, move.cardIds, move.rank)
        : this.matches.bluff(code, playerId, move.cardId);

    return result.ok ? null : result.message;
  }
}

export function botMove(view: BluffView): BotAction | null {
  const reply = briefingFor(view).reply;

  if (reply.action === 'play' && reply.cardIds.length === 0) {
    return null;
  }

  return reply;
}
