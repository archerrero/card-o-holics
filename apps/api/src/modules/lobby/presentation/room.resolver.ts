import {
  Args,
  ID,
  Int,
  Mutation,
  Query,
  Resolver,
} from '@nestjs/graphql';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Authenticate, CurrentUser } from '@nestjs/authentication';
import {
  EventBus,
  friendsOfEvent,
  type FriendsOfPayload,
} from '../../../infrastructure/events/index.js';
import {
  RoomError,
  RoomsService,
  type RoomUser,
} from '../application/rooms.service.js';
import { Room } from './room.model.js';

@Resolver(() => Room)
export class RoomResolver {
  constructor(
    private readonly rooms: RoomsService,
    private readonly events: EventBus,
  ) {}

  @Query(() => Room, { nullable: true })
  room(@Args('code') code: string): Room | null {
    return this.rooms.find(code);
  }

  @Authenticate({ optional: true })
  @Query(() => [Room], { name: 'rooms' })
  listRooms(@CurrentUser() user: RoomUser | null): Room[] {
    return this.rooms.visibleTo(user?.id ?? null);
  }

  @Authenticate({ optional: true })
  @Query(() => [Room])
  savedRooms(@CurrentUser() user: RoomUser | null): Room[] {
    if (!user) {
      return [];
    }

    const payload: FriendsOfPayload = { userId: user.id, friendIds: [] };
    this.events.publish(friendsOfEvent(payload));

    return this.rooms.savedFor(user.id, payload.friendIds);
  }

  @Mutation(() => Room)
  async createRoom(
    @CurrentUser() user: RoomUser,
    @Args('name') name: string,
    @Args('gameId') gameId: string,
    @Args('seatCount', { type: () => Int, nullable: true })
    seatCount?: number | null,
    @Args('listed', { type: () => Boolean, nullable: true })
    listed?: boolean | null,
    @Args('permanent', { type: () => Boolean, nullable: true })
    permanent?: boolean | null,
  ): Promise<Room> {
    const room = run(() =>
      this.rooms.create(user, name, gameId, { seatCount, listed, permanent }),
    );
    await this.rooms.remember(room);

    return room;
  }

  @Mutation(() => Room)
  openSavedRoom(
    @CurrentUser() user: RoomUser,
    @Args('id', { type: () => ID }) id: string,
  ): Room {
    return run(() => this.rooms.openSaved(user, id));
  }

  @Mutation(() => Room)
  async updateRoom(
    @CurrentUser() user: RoomUser,
    @Args('code') code: string,
    @Args('name') name: string,
    @Args('seatCount', { type: () => Int }) seatCount: number,
    @Args('listed', { type: () => Boolean }) listed: boolean,
  ): Promise<Room> {
    const room = run(() =>
      this.rooms.update(user.id, code, { name, seatCount, listed }),
    );
    await this.rooms.remember(room);

    return room;
  }

  @Mutation(() => Room)
  joinRoom(@CurrentUser() user: RoomUser, @Args('code') code: string): Room {
    return run(() => this.rooms.join(user, code));
  }

  @Mutation(() => Boolean)
  leaveRoom(@CurrentUser() user: RoomUser, @Args('code') code: string): boolean {
    run(() => {
      this.rooms.leave(user.id, code);
    });

    return true;
  }

  @Mutation(() => Room)
  randomizeLeader(
    @CurrentUser() user: RoomUser,
    @Args('code') code: string,
  ): Room {
    return run(() => this.rooms.randomizeLeader(user.id, code));
  }

  @Mutation(() => Room)
  startRoom(
    @CurrentUser() user: RoomUser,
    @Args('code') code: string,
    @Args('leaderId') leaderId: string,
    @Args('cardsEach', { type: () => Int, nullable: true })
    cardsEach?: number | null,
  ): Room {
    return run(() => this.rooms.start(user.id, code, leaderId, cardsEach));
  }
}

function run<T>(work: () => T): T {
  try {
    return work();
  } catch (error: unknown) {
    if (error instanceof RoomError) {
      if (error.kind === 'missing') {
        throw new NotFoundException(error.message);
      }

      if (error.kind === 'forbidden') {
        throw new ForbiddenException(error.message);
      }

      throw new BadRequestException(error.message);
    }

    throw error;
  }
}
