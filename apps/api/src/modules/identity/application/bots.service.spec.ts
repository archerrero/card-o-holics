import type { DomainEvent } from '../../../infrastructure/events/domain-event.js';
import { EventBus } from '../../../infrastructure/events/event-bus.js';
import {
  BOT_REMOVED,
  type BotRemovedPayload,
} from '../../../infrastructure/events/bot-removed.event.js';
import {
  SEAT_REQUESTED,
  type SeatRequestedPayload,
} from '../../../infrastructure/events/seat-requested.event.js';
import type { AccountUser } from './accounts.repository.js';
import { AdminsError } from './admins.service.js';
import { BotsService, parseBotUrl } from './bots.service.js';
import type { BotPlayer } from './bots.service.js';

class FakeBus extends EventBus {
  publish<TPayload>(event: DomainEvent<TPayload>): void {
    if (event.name === SEAT_REQUESTED) {
      const payload = event.payload as SeatRequestedPayload;
      payload.error =
        payload.botUrl && payload.code === 'HEARTS'
          ? 'AI players can join Bluff for now.'
          : null;
    }
  }

  subscribe(): void {}
}

class BlockingBus extends EventBus {
  publish<TPayload>(event: DomainEvent<TPayload>): void {
    if (event.name === BOT_REMOVED) {
      const payload = event.payload as BotRemovedPayload;
      payload.error = 'Wait until the hand ends.';
    }
  }

  subscribe(): void {}
}

class MemoryAccounts {
  readonly bots: BotPlayer[] = [];
  taken = false;

  listBots(): Promise<BotPlayer[]> {
    return Promise.resolve(this.bots);
  }

  isNicknameTaken(): Promise<boolean> {
    return Promise.resolve(this.taken);
  }

  findBot(id: string): Promise<BotPlayer | null> {
    return Promise.resolve(this.bots.find((bot) => bot.id === id) ?? null);
  }

  deleted: string[] = [];

  deleteBot(id: string): Promise<boolean> {
    const index = this.bots.findIndex((bot) => bot.id === id);

    if (index < 0) {
      return Promise.resolve(false);
    }

    this.bots.splice(index, 1);
    this.deleted.push(id);

    return Promise.resolve(true);
  }

  create(input: {
    nickname: string;
    botUrl?: string | null;
  }): Promise<{ id: string; nickname: string }> {
    const bot = {
      id: 'bot-1',
      nickname: input.nickname,
      url: input.botUrl ?? '',
    };
    this.bots.push(bot);

    return Promise.resolve(bot);
  }
}

const admin: AccountUser = {
  id: 'ada',
  email: 'ada@example.com',
  emailVerified: true,
  nickname: 'Ada',
  admin: true,
};

const player: AccountUser = { ...admin, id: 'grace', admin: false };

describe('BotsService', () => {
  it('lets an admin create a bot and seat it', async () => {
    const memory = new MemoryAccounts();
    const bots = new BotsService(memory as never, new FakeBus());
    const created = await bots.create(
      admin,
      '  Hal  ',
      'https://bot.example/move',
    );

    expect(created).toMatchObject({
      nickname: 'Hal',
      url: 'https://bot.example/move',
    });
    await expect(bots.addToRoom(admin, 'BLUFF1', created.id)).resolves.toBeUndefined();
    await expect(bots.addToRoom(admin, 'HEARTS', created.id)).rejects.toThrow(
      /Bluff/,
    );
  });

  it('rejects players who are not admins and bad addresses', async () => {
    const bots = new BotsService(new MemoryAccounts() as never, new FakeBus());

    await expect(bots.remove(player, 'bot-1')).rejects.toBeInstanceOf(AdminsError);
    await expect(bots.list(player)).rejects.toBeInstanceOf(AdminsError);
    expect(() => parseBotUrl('ftp://files.example/bot')).toThrow(/http/);
    expect(() => parseBotUrl('https://user:secret@bot.example/move')).toThrow(
      /password/,
    );
  });

  it('removes a bot after the table lets them go', async () => {
    const memory = new MemoryAccounts();
    const bots = new BotsService(memory as never, new FakeBus());
    const created = await bots.create(admin, 'Hal', 'https://bot.example/move');

    await bots.remove(admin, created.id);

    expect(memory.deleted).toEqual([created.id]);
    await expect(bots.remove(admin, created.id)).rejects.toThrow(/does not exist/);

    const blocked = new BotsService(memory as never, new BlockingBus());
    const again = await blocked.create(admin, 'Hal', 'https://bot.example/move');

    await expect(blocked.remove(admin, again.id)).rejects.toThrow(/hand ends/);
    expect(memory.bots.map((bot) => bot.id)).toContain(again.id);
  });
});
