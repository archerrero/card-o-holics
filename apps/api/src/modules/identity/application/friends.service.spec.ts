import type { DomainEvent } from '../../../infrastructure/events/domain-event.js';
import { EventBus } from '../../../infrastructure/events/event-bus.js';
import {
  SEAT_REQUESTED,
  type SeatRequestedPayload,
} from '../../../infrastructure/events/seat-requested.event.js';
import type { AccountUser } from './accounts.repository.js';
import { FriendsError, FriendsService } from './friends.service.js';
import type {
  FriendLink,
  FriendPerson,
  FriendsBoard,
  FriendsRepository,
  NoticeView,
} from './friends.repository.js';

class FakeBus extends EventBus {
  private readonly handlers = new Map<
    string,
    Array<(event: DomainEvent<unknown>) => void>
  >();

  publish<TPayload>(event: DomainEvent<TPayload>): void {
    for (const handler of this.handlers.get(event.name) ?? []) {
      handler(event);
    }
  }

  subscribe<TPayload>(
    name: string,
    handler: (event: DomainEvent<TPayload>) => void,
  ): void {
    const handlers = this.handlers.get(name) ?? [];
    handlers.push(handler as (event: DomainEvent<unknown>) => void);
    this.handlers.set(name, handlers);
  }
}

class MemoryFriends {
  readonly people = new Map<string, FriendPerson>();
  readonly links: FriendLink[] = [];
  readonly notes: Array<NoticeView & { userId: string }> = [];

  findById(id: string): Promise<FriendPerson | null> {
    return Promise.resolve(this.people.get(id) ?? null);
  }

  findByNickname(nickname: string): Promise<FriendPerson | null> {
    const found = [...this.people.values()].find(
      (person) => person.nickname.toLowerCase() === nickname.toLowerCase(),
    );

    return Promise.resolve(found ?? null);
  }

  findLink(requesterId: string, addresseeId: string): Promise<FriendLink | null> {
    return Promise.resolve(
      this.links.find(
        (link) =>
          link.requesterId === requesterId && link.addresseeId === addresseeId,
      ) ?? null,
    );
  }

  insertPending(requesterId: string, addresseeId: string): Promise<void> {
    this.links.push({ requesterId, addresseeId, status: 'pending' });
    return Promise.resolve();
  }

  setAccepted(requesterId: string, addresseeId: string): Promise<void> {
    const link = this.links.find(
      (item) =>
        item.requesterId === requesterId && item.addresseeId === addresseeId,
    );

    if (link) {
      link.status = 'accepted';
    }

    return Promise.resolve();
  }

  remove(requesterId: string, addresseeId: string): Promise<void> {
    const index = this.links.findIndex(
      (link) =>
        link.requesterId === requesterId && link.addresseeId === addresseeId,
    );

    if (index >= 0) {
      this.links.splice(index, 1);
    }

    return Promise.resolve();
  }

  board(): Promise<FriendsBoard> {
    return Promise.resolve({
      friends: [],
      incoming: [],
      outgoing: [],
      recent: [],
    });
  }

  remember(): Promise<void> {
    return Promise.resolve();
  }

  addNotice(userId: string, kind: string, body: string): Promise<void> {
    this.notes.push({
      id: String(this.notes.length + 1),
      userId,
      kind,
      body,
      createdAt: new Date(),
    });
    return Promise.resolve();
  }

  unseen(userId: string): Promise<NoticeView[]> {
    return Promise.resolve(this.notes.filter((note) => note.userId === userId));
  }

  see(): Promise<void> {
    return Promise.resolve();
  }

  acceptedLinks(): Promise<Array<{ requesterId: string; addresseeId: string }>> {
    return Promise.resolve(
      this.links
        .filter((link) => link.status === 'accepted')
        .map((link) => ({
          requesterId: link.requesterId,
          addresseeId: link.addresseeId,
        })),
    );
  }
}

const ada: AccountUser = {
  id: 'ada',
  email: 'ada@example.com',
  emailVerified: true,
  nickname: 'Ada',
  admin: false,
};

describe('FriendsService', () => {
  it('asks, accepts a mutual request, and notifies the other player', async () => {
    const memory = new MemoryFriends();
    memory.people.set('ada', { id: 'ada', nickname: 'Ada' });
    memory.people.set('grace', { id: 'grace', nickname: 'Grace' });
    const friends = new FriendsService(
      memory as unknown as FriendsRepository,
      new FakeBus(),
    );

    await friends.request(ada, 'grace');
    await expect(friends.request(ada, 'grace')).rejects.toThrow(FriendsError);
    expect(memory.notes.map((note) => note.body)).toEqual([
      'Ada asked to be friends.',
    ]);

    await friends.request(
      { ...ada, id: 'grace', nickname: 'Grace' },
      'ada',
    );
    expect(memory.links).toEqual([
      { requesterId: 'ada', addresseeId: 'grace', status: 'accepted' },
    ]);
    expect(memory.notes.at(-1)?.body).toBe('Grace accepted your friend request.');
  });

  it('seats a friend and leaves them a notice', async () => {
    const memory = new MemoryFriends();
    memory.people.set('grace', { id: 'grace', nickname: 'Grace' });
    memory.links.push({
      requesterId: 'ada',
      addresseeId: 'grace',
      status: 'accepted',
    });
    const bus = new FakeBus();
    bus.subscribe<SeatRequestedPayload>(SEAT_REQUESTED, (event) => {
      event.payload.notice = `${event.payload.hostNickname} added you to Kitchen.`;
    });
    const friends = new FriendsService(
      memory as unknown as FriendsRepository,
      bus,
    );

    await friends.addToRoom(ada, 'CODE01', 'grace');

    expect(memory.notes).toMatchObject([
      {
        userId: 'grace',
        kind: 'room-invite',
        body: 'Ada added you to Kitchen.',
      },
    ]);
    await expect(friends.addToRoom(ada, 'CODE01', 'lin')).rejects.toThrow(
      /friend first/,
    );
  });
});
