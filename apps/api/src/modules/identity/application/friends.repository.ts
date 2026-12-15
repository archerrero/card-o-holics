import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Database } from '../../../infrastructure/database/database.js';
import { users } from '../infrastructure/account.tables.js';
import {
  friendships,
  notices,
  recentPlayers,
} from '../infrastructure/friend.tables.js';

export type FriendPerson = {
  id: string;
  nickname: string;
};

export type FriendLink = {
  requesterId: string;
  addresseeId: string;
  status: 'pending' | 'accepted';
};

export type FriendRequestView = {
  person: FriendPerson;
  createdAt: Date;
};

export type RecentPlayerView = {
  person: FriendPerson;
  playedAt: Date;
};

export type FriendsBoard = {
  friends: FriendPerson[];
  incoming: FriendRequestView[];
  outgoing: FriendPerson[];
  recent: RecentPlayerView[];
};

export type NoticeView = {
  id: string;
  kind: string;
  body: string;
  createdAt: Date;
};

@Injectable()
export class FriendsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async acceptedLinks(): Promise<Array<{ requesterId: string; addresseeId: string }>> {
    return this.db
      .select({
        requesterId: friendships.requesterId,
        addresseeId: friendships.addresseeId,
      })
      .from(friendships)
      .where(eq(friendships.status, 'accepted'));
  }

  async findById(id: string): Promise<FriendPerson | null> {
    const [row] = await this.db
      .select({ id: users.id, nickname: users.nickname })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return row ?? null;
  }

  async findByNickname(nickname: string): Promise<FriendPerson | null> {
    const [row] = await this.db
      .select({ id: users.id, nickname: users.nickname })
      .from(users)
      .where(sql`lower(${users.nickname}) = lower(${nickname})`)
      .limit(1);

    return row ?? null;
  }

  async findLink(
    requesterId: string,
    addresseeId: string,
  ): Promise<FriendLink | null> {
    const [row] = await this.db
      .select({
        requesterId: friendships.requesterId,
        addresseeId: friendships.addresseeId,
        status: friendships.status,
      })
      .from(friendships)
      .where(
        and(
          eq(friendships.requesterId, requesterId),
          eq(friendships.addresseeId, addresseeId),
        ),
      )
      .limit(1);

    if (!row || (row.status !== 'pending' && row.status !== 'accepted')) {
      return null;
    }

    return {
      requesterId: row.requesterId,
      addresseeId: row.addresseeId,
      status: row.status,
    };
  }

  async insertPending(requesterId: string, addresseeId: string): Promise<void> {
    await this.db.insert(friendships).values({
      requesterId,
      addresseeId,
      status: 'pending',
      createdAt: new Date(),
    });
  }

  async setAccepted(requesterId: string, addresseeId: string): Promise<void> {
    await this.db
      .update(friendships)
      .set({ status: 'accepted' })
      .where(
        and(
          eq(friendships.requesterId, requesterId),
          eq(friendships.addresseeId, addresseeId),
        ),
      );
  }

  async remove(requesterId: string, addresseeId: string): Promise<void> {
    await this.db
      .delete(friendships)
      .where(
        and(
          eq(friendships.requesterId, requesterId),
          eq(friendships.addresseeId, addresseeId),
        ),
      );
  }

  async board(userId: string): Promise<FriendsBoard> {
    const requester = alias(users, 'requester');
    const addressee = alias(users, 'addressee');
    const links = await this.db
      .select({
        requesterId: friendships.requesterId,
        addresseeId: friendships.addresseeId,
        status: friendships.status,
        createdAt: friendships.createdAt,
        requesterName: requester.nickname,
        addresseeName: addressee.nickname,
      })
      .from(friendships)
      .innerJoin(requester, eq(friendships.requesterId, requester.id))
      .innerJoin(addressee, eq(friendships.addresseeId, addressee.id))
      .where(
        or(
          eq(friendships.requesterId, userId),
          eq(friendships.addresseeId, userId),
        ),
      );

    const friends: FriendPerson[] = [];
    const incoming: FriendRequestView[] = [];
    const outgoing: FriendPerson[] = [];

    for (const link of links) {
      const other =
        link.requesterId === userId
          ? { id: link.addresseeId, nickname: link.addresseeName }
          : { id: link.requesterId, nickname: link.requesterName };

      if (link.status === 'accepted') {
        friends.push(other);
      } else if (link.addresseeId === userId) {
        incoming.push({ person: other, createdAt: link.createdAt });
      } else if (link.requesterId === userId) {
        outgoing.push(other);
      }
    }

    friends.sort((left, right) => left.nickname.localeCompare(right.nickname));

    const recentRows = await this.db
      .select({
        id: users.id,
        nickname: users.nickname,
        playedAt: recentPlayers.playedAt,
      })
      .from(recentPlayers)
      .innerJoin(users, eq(recentPlayers.otherId, users.id))
      .where(eq(recentPlayers.userId, userId))
      .orderBy(desc(recentPlayers.playedAt))
      .limit(12);

    return {
      friends,
      incoming,
      outgoing,
      recent: recentRows.map((row) => ({
        person: { id: row.id, nickname: row.nickname },
        playedAt: row.playedAt,
      })),
    };
  }

  async remember(userIds: readonly string[], playedAt: Date): Promise<void> {
    for (const userId of userIds) {
      for (const otherId of userIds) {
        if (userId === otherId) {
          continue;
        }

        await this.db
          .insert(recentPlayers)
          .values({ userId, otherId, playedAt })
          .onConflictDoUpdate({
            target: [recentPlayers.userId, recentPlayers.otherId],
            set: { playedAt },
          });
      }
    }
  }

  async addNotice(userId: string, kind: string, body: string): Promise<void> {
    await this.db.insert(notices).values({
      id: randomUUID(),
      userId,
      kind,
      body,
      createdAt: new Date(),
      seenAt: null,
    });
  }

  async unseen(userId: string): Promise<NoticeView[]> {
    return this.db
      .select({
        id: notices.id,
        kind: notices.kind,
        body: notices.body,
        createdAt: notices.createdAt,
      })
      .from(notices)
      .where(and(eq(notices.userId, userId), isNull(notices.seenAt)))
      .orderBy(notices.createdAt);
  }

  async see(userId: string, ids: readonly string[]): Promise<void> {
    if (ids.length === 0) {
      return;
    }

    await this.db
      .update(notices)
      .set({ seenAt: new Date() })
      .where(and(eq(notices.userId, userId), inArray(notices.id, [...ids])));
  }
}
