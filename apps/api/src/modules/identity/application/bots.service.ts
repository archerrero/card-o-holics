import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import {
  botRemovedEvent,
  EventBus,
  seatRequestedEvent,
  type BotRemovedPayload,
  type SeatRequestedPayload,
} from '../../../infrastructure/events/index.js';
import {
  AccountFieldError,
  parseNickname,
} from './account-fields.js';
import { AdminsError } from './admins.service.js';
import {
  AccountsRepository,
  type AccountUser,
} from './accounts.repository.js';

export type BotPlayer = {
  id: string;
  nickname: string;
  url: string;
};

@Injectable()
export class BotsService {
  constructor(
    private readonly accounts: AccountsRepository,
    private readonly events: EventBus,
  ) {}

  async list(actor: AccountUser): Promise<BotPlayer[]> {
    this.requireAdmin(actor);

    return this.accounts.listBots();
  }

  async create(
    actor: AccountUser,
    nickname: string,
    url: string,
  ): Promise<BotPlayer> {
    this.requireAdmin(actor);
    const name = readNickname(nickname);
    const address = parseBotUrl(url);

    if (await this.accounts.isNicknameTaken(name)) {
      throw new AdminsError('That nickname is taken');
    }

    const account = await this.accounts.create({
      email: `bot.${randomUUID()}@players.invalid`,
      emailVerified: true,
      passwordHash: null,
      nickname: name,
      bio: null,
      avatarUrl: null,
      botUrl: address,
    });

    return {
      id: account.id,
      nickname: account.nickname,
      url: address,
    };
  }

  async remove(actor: AccountUser, botId: string): Promise<void> {
    this.requireAdmin(actor);
    const bot = await this.accounts.findBot(botId);

    if (!bot) {
      throw new AdminsError('That AI player does not exist.');
    }

    const payload: BotRemovedPayload = { userId: bot.id, error: null };
    this.events.publish(botRemovedEvent(payload));

    if (payload.error) {
      throw new AdminsError(payload.error);
    }

    const removed = await this.accounts.deleteBot(bot.id);

    if (!removed) {
      throw new AdminsError('That AI player does not exist.');
    }
  }

  async addToRoom(
    actor: AccountUser,
    code: string,
    botId: string,
  ): Promise<void> {
    this.requireAdmin(actor);
    const bot = await this.accounts.findBot(botId);

    if (!bot) {
      throw new AdminsError('That AI player does not exist.');
    }

    const payload: SeatRequestedPayload = {
      hostId: actor.id,
      hostNickname: actor.nickname,
      code,
      player: { id: bot.id, nickname: bot.nickname },
      botUrl: bot.url,
      error: null,
      notice: null,
    };

    this.events.publish(seatRequestedEvent(payload));

    if (payload.error) {
      throw new AdminsError(payload.error);
    }
  }

  private requireAdmin(actor: AccountUser): void {
    if (!actor.admin) {
      throw new AdminsError('Only an admin can change AI players.', true);
    }
  }
}

export function parseBotUrl(value: string): string {
  const trimmed = value.trim();
  let url: URL;

  try {
    url = new URL(trimmed);
  } catch {
    throw new AdminsError('Enter an http or https address.');
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new AdminsError('Enter an http or https address.');
  }

  if (url.username || url.password) {
    throw new AdminsError('The address cannot include a password.');
  }

  if (trimmed.length > 300) {
    throw new AdminsError('That address is too long.');
  }

  return url.toString();
}

function readNickname(value: string): string {
  try {
    return parseNickname(value);
  } catch (error: unknown) {
    if (error instanceof AccountFieldError) {
      throw new AdminsError(error.message);
    }

    throw error;
  }
}
