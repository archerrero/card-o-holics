import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { AccountUser } from '../application/accounts.repository.js';
import { adminIsLocked, type ManagedUser } from '../application/admins.js';
import { AdminsError, AdminsService } from '../application/admins.service.js';
import { ManagedPlayer } from './admins.model.js';

@Resolver()
export class AdminsResolver {
  constructor(private readonly admins: AdminsService) {}

  @Query(() => [ManagedPlayer], { name: 'admins' })
  adminsList(@CurrentUser() user: AccountUser): Promise<ManagedPlayer[]> {
    return this.run(user, () => this.admins.list(user));
  }

  @Mutation(() => [ManagedPlayer])
  setAdmin(
    @CurrentUser() user: AccountUser,
    @Args('nickname') nickname: string,
    @Args('admin') admin: boolean,
  ): Promise<ManagedPlayer[]> {
    return this.run(user, () => this.admins.set(user, nickname, admin));
  }

  private async run(
    user: AccountUser,
    work: () => Promise<ManagedUser[]>,
  ): Promise<ManagedPlayer[]> {
    try {
      const players = await work();

      return players.map((player) => ({
        id: player.id,
        nickname: player.nickname,
        email: player.email,
        locked: adminIsLocked(user.id, player),
      }));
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
