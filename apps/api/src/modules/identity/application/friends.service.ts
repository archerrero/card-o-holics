import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  EventBus,
  FRIENDS_OF,
  type FriendsOfPayload,
  ROOM_STARTED,
  type RoomStartedPayload,
  seatRequestedEvent,
  type SeatRequestedPayload,
} from '../../../infrastructure/events/index.js';
import type { AccountUser } from './accounts.repository.js';
import {
  FriendsRepository,
  type FriendsBoard,
  type NoticeView,
} from './friends.repository.js';

export class FriendsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FriendsError';
  }
}

@Injectable()
export class FriendsService implements OnModuleInit {
  private readonly circles = new Map<string, Set<string>>();

  constructor(
    private readonly friends: FriendsRepository,
    private readonly events: EventBus,
  ) {}

  async onModuleInit(): Promise<void> {
    this.events.subscribe<FriendsOfPayload>(FRIENDS_OF, (event) => {
      event.payload.friendIds = [
        ...(this.circles.get(event.payload.userId) ?? []),
      ];
    });
    this.events.subscribe<RoomStartedPayload>(ROOM_STARTED, (event) => {
      const userIds = event.payload.players.map((player) => player.userId);
      this.friends.remember(userIds, event.occurredAt).catch(() => {
        return undefined;
      });
    });

    const links = await this.friends.acceptedLinks();

    for (const link of links) {
      this.rememberPair(link.requesterId, link.addresseeId);
    }
  }

  board(userId: string): Promise<FriendsBoard> {
    return this.friends.board(userId);
  }

  notices(userId: string): Promise<NoticeView[]> {
    return this.friends.unseen(userId);
  }

  see(userId: string, ids: readonly string[]): Promise<void> {
    return this.friends.see(userId, ids);
  }

  async request(user: AccountUser, otherId: string): Promise<void> {
    if (otherId === user.id) {
      throw new FriendsError('You can’t add yourself.');
    }

    const other = await this.friends.findById(otherId);

    if (!other) {
      throw new FriendsError('No player uses that account.');
    }

    await this.ask(user, other);
  }

  async requestByNickname(user: AccountUser, nickname: string): Promise<void> {
    const cleaned = nickname.trim().replace(/\s+/g, ' ');
    const other = await this.friends.findByNickname(cleaned);

    if (!other) {
      throw new FriendsError('No player uses that nickname.');
    }

    if (other.id === user.id) {
      throw new FriendsError('You can’t add yourself.');
    }

    await this.ask(user, other);
  }

  async accept(user: AccountUser, otherId: string): Promise<void> {
    const incoming = await this.friends.findLink(otherId, user.id);

    if (incoming?.status !== 'pending') {
      throw new FriendsError('That request is gone.');
    }

    await this.friends.setAccepted(otherId, user.id);
    this.rememberPair(otherId, user.id);
    await this.friends.addNotice(
      otherId,
      'friend-accepted',
      `${user.nickname} accepted your friend request.`,
    );
  }

  async decline(userId: string, otherId: string): Promise<void> {
    const incoming = await this.friends.findLink(otherId, userId);

    if (incoming?.status !== 'pending') {
      throw new FriendsError('That request is gone.');
    }

    await this.friends.remove(otherId, userId);
  }

  async addToRoom(
    user: AccountUser,
    code: string,
    friendId: string,
  ): Promise<void> {
    const friend = await this.requireFriend(user.id, friendId);
    const payload: SeatRequestedPayload = {
      hostId: user.id,
      hostNickname: user.nickname,
      code,
      player: friend,
      botUrl: null,
      error: null,
      notice: null,
    };

    this.events.publish(seatRequestedEvent(payload));

    if (payload.error) {
      throw new FriendsError(payload.error);
    }

    if (payload.notice) {
      await this.friends.addNotice(friend.id, 'room-invite', payload.notice);
    }
  }

  private async ask(
    user: AccountUser,
    other: { id: string; nickname: string },
  ): Promise<void> {
    const forward = await this.friends.findLink(user.id, other.id);
    const reverse = await this.friends.findLink(other.id, user.id);

    if (forward?.status === 'accepted' || reverse?.status === 'accepted') {
      throw new FriendsError(`You’re already friends with ${other.nickname}.`);
    }

    if (forward?.status === 'pending') {
      throw new FriendsError(`You already asked ${other.nickname}.`);
    }

    if (reverse?.status === 'pending') {
      await this.friends.setAccepted(other.id, user.id);
      this.rememberPair(other.id, user.id);
      await this.friends.addNotice(
        other.id,
        'friend-accepted',
        `${user.nickname} accepted your friend request.`,
      );
      return;
    }

    await this.friends.insertPending(user.id, other.id);
    await this.friends.addNotice(
      other.id,
      'friend-request',
      `${user.nickname} asked to be friends.`,
    );
  }

  private async requireFriend(
    userId: string,
    friendId: string,
  ): Promise<{ id: string; nickname: string }> {
    const forward = await this.friends.findLink(userId, friendId);
    const reverse = await this.friends.findLink(friendId, userId);
    const accepted =
      forward?.status === 'accepted' || reverse?.status === 'accepted';

    if (!accepted) {
      throw new FriendsError('Add them as a friend first.');
    }

    const friend = await this.friends.findById(friendId);

    if (!friend) {
      throw new FriendsError('No player uses that account.');
    }

    return friend;
  }

  private rememberPair(leftId: string, rightId: string): void {
    const left = this.circles.get(leftId) ?? new Set<string>();
    left.add(rightId);
    this.circles.set(leftId, left);
    const right = this.circles.get(rightId) ?? new Set<string>();
    right.add(leftId);
    this.circles.set(rightId, right);
  }
}
