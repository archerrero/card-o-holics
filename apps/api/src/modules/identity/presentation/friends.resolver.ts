import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { BadRequestException } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import type { AccountUser } from '../application/accounts.repository.js';
import {
  FriendsError,
  FriendsService,
} from '../application/friends.service.js';
import { FriendsBoard, Notice } from './friends.model.js';

@Resolver()
export class FriendsResolver {
  constructor(private readonly friends: FriendsService) {}

  @Query(() => FriendsBoard, { name: 'friends' })
  async friendsBoard(@CurrentUser() user: AccountUser): Promise<FriendsBoard> {
    return toBoard(await this.friends.board(user.id));
  }

  @Query(() => [Notice])
  async notices(@CurrentUser() user: AccountUser): Promise<Notice[]> {
    const rows = await this.friends.notices(user.id);

    return rows.map((notice) => ({
      id: notice.id,
      kind: notice.kind,
      body: notice.body,
      createdAt: notice.createdAt.toISOString(),
    }));
  }

  @Mutation(() => FriendsBoard)
  requestFriend(
    @CurrentUser() user: AccountUser,
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<FriendsBoard> {
    return this.after(user, () => this.friends.request(user, userId));
  }

  @Mutation(() => FriendsBoard)
  requestFriendByNickname(
    @CurrentUser() user: AccountUser,
    @Args('nickname') nickname: string,
  ): Promise<FriendsBoard> {
    return this.after(user, () => this.friends.requestByNickname(user, nickname));
  }

  @Mutation(() => FriendsBoard)
  acceptFriend(
    @CurrentUser() user: AccountUser,
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<FriendsBoard> {
    return this.after(user, () => this.friends.accept(user, userId));
  }

  @Mutation(() => FriendsBoard)
  declineFriend(
    @CurrentUser() user: AccountUser,
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<FriendsBoard> {
    return this.after(user, () => this.friends.decline(user.id, userId));
  }

  @Mutation(() => Boolean)
  async addFriendToRoom(
    @CurrentUser() user: AccountUser,
    @Args('code') code: string,
    @Args('userId', { type: () => ID }) userId: string,
  ): Promise<boolean> {
    try {
      await this.friends.addToRoom(user, code, userId);
    } catch (error: unknown) {
      if (error instanceof FriendsError) {
        throw new BadRequestException(error.message);
      }

      throw error;
    }

    return true;
  }

  @Mutation(() => Boolean)
  async seeNotices(
    @CurrentUser() user: AccountUser,
    @Args('ids', { type: () => [ID] }) ids: string[],
  ): Promise<boolean> {
    await this.friends.see(user.id, ids);
    return true;
  }

  private async after(
    user: AccountUser,
    work: () => Promise<void>,
  ): Promise<FriendsBoard> {
    try {
      await work();
    } catch (error: unknown) {
      if (error instanceof FriendsError) {
        throw new BadRequestException(error.message);
      }

      throw error;
    }

    return toBoard(await this.friends.board(user.id));
  }
}

function toBoard(
  board: Awaited<ReturnType<FriendsService['board']>>,
): FriendsBoard {
  return {
    friends: board.friends,
    incoming: board.incoming.map((request) => ({
      person: request.person,
      createdAt: request.createdAt.toISOString(),
    })),
    outgoing: board.outgoing,
    recent: board.recent.map((player) => ({
      person: player.person,
      playedAt: player.playedAt.toISOString(),
    })),
  };
}
