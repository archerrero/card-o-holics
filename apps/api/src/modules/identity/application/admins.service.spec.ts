import {
  AccountsRepository,
  type AccountUser,
} from './accounts.repository.js';
import { AdminsError, AdminsService } from './admins.service.js';
import { BOOTSTRAP_ADMIN_EMAIL, type ManagedUser } from './admins.js';

class MemoryAccounts {
  readonly people: ManagedUser[] = [];
  grantedEmail: string | null = null;

  findManagedByEmail(email: string): Promise<ManagedUser | null> {
    return Promise.resolve(
      this.people.find((person) => person.email === email) ?? null,
    );
  }

  findManagedByNickname(nickname: string): Promise<ManagedUser | null> {
    const found = this.people.find(
      (person) => person.nickname.toLowerCase() === nickname.toLowerCase(),
    );

    return Promise.resolve(found ?? null);
  }

  listAdmins(): Promise<ManagedUser[]> {
    return Promise.resolve(this.people.filter((person) => person.admin));
  }

  setAdmin(id: string, admin: boolean): Promise<void> {
    const person = this.people.find((item) => item.id === id);

    if (person) {
      person.admin = admin;
    }

    return Promise.resolve();
  }

  grantAdminByEmail(email: string): Promise<void> {
    this.grantedEmail = email;
    const person = this.people.find(
      (item) => item.email.toLowerCase() === email.toLowerCase(),
    );

    if (person) {
      person.admin = true;
    }

    return Promise.resolve();
  }
}

function user(partial: {
  id: string;
  email: string;
  nickname: string;
  admin: boolean;
}): AccountUser {
  return {
    emailVerified: true,
    ...partial,
  };
}

const mark = user({
  id: 'mark',
  email: BOOTSTRAP_ADMIN_EMAIL,
  nickname: 'Mark',
  admin: true,
});

const ada = user({
  id: 'ada',
  email: 'ada@example.com',
  nickname: 'Ada',
  admin: true,
});

const grace = user({
  id: 'grace',
  email: 'grace@example.com',
  nickname: 'Grace',
  admin: false,
});

function serviceWith(...people: AccountUser[]): {
  service: AdminsService;
  memory: MemoryAccounts;
} {
  const memory = new MemoryAccounts();
  memory.people.push(
    ...people.map((person) => ({
      id: person.id,
      email: person.email,
      nickname: person.nickname,
      admin: person.admin,
    })),
  );

  return {
    memory,
    service: new AdminsService(memory as unknown as AccountsRepository),
  };
}

describe('AdminsService', () => {
  it('grants the bootstrap admin when the app starts', async () => {
    const { service, memory } = serviceWith({ ...mark, admin: false });

    await service.onModuleInit();

    expect(memory.grantedEmail).toBe(BOOTSTRAP_ADMIN_EMAIL);
    expect(memory.people[0]?.admin).toBe(true);
  });

  it('lets an admin grant and remove admin by nickname or email', async () => {
    const { service, memory } = serviceWith(mark, ada, grace);

    await service.set(mark, '  grace  ', true);
    expect(memory.people.find((person) => person.id === 'grace')?.admin).toBe(
      true,
    );

    await service.set(mark, '  ADA@Example.com ', false);
    expect(memory.people.find((person) => person.id === 'ada')?.admin).toBe(
      false,
    );
    await expect(service.list(mark)).resolves.toEqual([
      expect.objectContaining({ id: 'mark', admin: true }),
      expect.objectContaining({ id: 'grace', admin: true }),
    ]);
  });

  it('rejects players who are not admins', async () => {
    const { service } = serviceWith(mark, grace);

    await expect(service.list(grace)).rejects.toEqual(
      expect.objectContaining({ forbidden: true }),
    );
    await expect(service.set(grace, 'Ada', true)).rejects.toBeInstanceOf(
      AdminsError,
    );
  });

  it('keeps the bootstrap admin and the signed-in admin in place', async () => {
    const { service, memory } = serviceWith(mark, ada);

    await expect(service.set(ada, 'Mark', false)).rejects.toThrow(
      /always stays/,
    );
    await expect(service.set(ada, 'ada', false)).rejects.toThrow(
      /your own admin/,
    );
    expect(memory.people.every((person) => person.admin)).toBe(true);
  });

  it('asks for a real player', async () => {
    const { service } = serviceWith(mark);

    await expect(service.set(mark, '   ', true)).rejects.toThrow(/nickname or email/);
    await expect(service.set(mark, 'Nobody', true)).rejects.toThrow(/No player/);
  });
});
