import { CurrentUser } from '@nestjs/authentication';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import type { AccountUser } from '../application/accounts.repository.js';
import { AdminsError } from '../application/admins.service.js';
import { BotsService } from '../application/bots.service.js';
import { BotPlayer } from './bots.model.js';

@Resolver()
export class BotsResolver {
  constructor(private readonly bots: BotsService) {}

  @Query(() => [BotPlayer], { name: 'bots' })
  botsList(@CurrentUser() user: AccountUser): Promise<BotPlayer[]> {
    return this.run(user, () => this.bots.list(user));
  }

  @Mutation(() => BotPlayer)
  createBot(
    @CurrentUser() user: AccountUser,
    @Args('nickname') nickname: string,
    @Args('url') url: string,
  ): Promise<BotPlayer> {
    return this.run(user, () => this.bots.create(user, nickname, url));
  }

  @Mutation(() => Boolean)
  async deleteBot(
    @CurrentUser() user: AccountUser,
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<boolean> {
    await this.run(user, async () => {
      await this.bots.remove(user, userId);
      return true;
    });

    return true;
  }

  @Mutation(() => Boolean)
  async addBotToRoom(
    @CurrentUser() user: AccountUser,
    @Args('code') code: string,
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<boolean> {
    await this.run(user, async () => {
      await this.bots.addToRoom(user, code, userId);
      return true;
    });

    return true;
  }

  private async run<T>(user: AccountUser, work: () => Promise<T>): Promise<T> {
    try {
      return await work();
    } catch (error: unknown) {
      if (error instanceof AdminsError) {
        throw error.forbidden
          ? new ForbiddenException(error.message)
          : new BadRequestException(error.message);
      }

      throw error;
    }
  }
}
