import { randomUUID } from 'node:crypto';
import { ConflictException, Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, ne, sql } from 'drizzle-orm';
import type { Database } from '../../../infrastructure/database/database.js';
import { identities, users } from '../infrastructure/account.tables.js';
import { sessions } from '../infrastructure/auth.tables.js';
import { isBootstrapAdmin, type ManagedUser } from './admins.js';

export type AccountUser = {
  id: string;
  email: string;
  emailVerified: boolean;
  nickname: string;
  admin: boolean;
};

export type AccountView = AccountUser & {
  bio: string | null;
  avatarUrl: string | null;
  hasPassword: boolean;
  googleConnected: boolean;
  createdAt: Date;
};

export type NewAccount = {
  email: string;
  emailVerified: boolean;
  passwordHash: string | null;
  nickname: string;
  bio: string | null;
  avatarUrl: string | null;
  botUrl?: string | null;
};

type AccountRow = {
  id: string;
  email: string;
  emailVerified: boolean;
  nickname: string;
  bio: string | null;
  avatarUrl: string | null;
  passwordHash: string | null;
  admin: boolean;
  createdAt: Date;
  googleSubject: string | null;
};

@Injectable()
export class AccountsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async findUserById(id: string): Promise<AccountUser | null> {
    const [row] = await this.db
      .select({
        id: users.id,
        email: users.email,
        emailVerified: users.emailVerified,
        nickname: users.nickname,
        admin: users.admin,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return row ? toUser(row) : null;
  }

  async findById(id: string): Promise<AccountView | null> {
    const [row] = await this.selectAccount().where(eq(users.id, id)).limit(1);

    return row ? toView(row) : null;
  }

  async findByEmail(email: string): Promise<AccountView | null> {
    const [row] = await this.selectAccount()
      .where(eq(users.email, email))
      .limit(1);

    return row ? toView(row) : null;
  }

  async findByIdentity(
    provider: string,
    subject: string,
  ): Promise<AccountView | null> {
    const [row] = await this.selectAccount()
      .where(
        and(eq(identities.provider, provider), eq(identities.subject, subject)),
      )
      .limit(1);

    return row ? toView(row) : null;
  }

  async findCredentials(
    email: string,
  ): Promise<{ user: AccountUser; passwordHash: string | null } | null> {
    const [row] = await this.db
      .select({
        id: users.id,
        email: users.email,
        emailVerified: users.emailVerified,
        nickname: users.nickname,
        admin: users.admin,
        passwordHash: users.passwordHash,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (!row) {
      return null;
    }

    return {
      user: toUser(row),
      passwordHash: row.passwordHash,
    };
  }

  async findPasswordHash(id: string): Promise<string | null | undefined> {
    const [row] = await this.db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return row?.passwordHash;
  }

  async isNicknameTaken(
    nickname: string,
    exceptUserId?: string,
  ): Promise<boolean> {
    const nicknameMatch = sql`lower(${users.nickname}) = lower(${nickname})`;
    const [row] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(
        exceptUserId
          ? and(nicknameMatch, ne(users.id, exceptUserId))
          : nicknameMatch,
      )
      .limit(1);

    return row !== undefined;
  }

  async create(input: NewAccount): Promise<AccountView> {
    const now = new Date();
    const id = randomUUID();

    try {
      await this.db.insert(users).values({
        id,
        email: input.email,
        emailVerified: input.emailVerified,
        passwordHash: input.passwordHash,
        nickname: input.nickname,
        bio: input.bio,
        avatarUrl: input.avatarUrl,
        admin: isBootstrapAdmin(input.email),
        botUrl: input.botUrl ?? null,
        createdAt: now,
        updatedAt: now,
      });
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('That email or nickname is already taken');
      }

      throw error;
    }

    return {
      id,
      email: input.email,
      emailVerified: input.emailVerified,
      nickname: input.nickname,
      bio: input.bio,
      avatarUrl: input.avatarUrl,
      hasPassword: input.passwordHash !== null,
      googleConnected: false,
      admin: isBootstrapAdmin(input.email),
      createdAt: now,
    };
  }

  async updateProfile(
    id: string,
    profile: { nickname: string; bio: string | null; avatarUrl: string | null },
  ): Promise<AccountView | null> {
    await this.db
      .update(users)
      .set({ ...profile, updatedAt: new Date() })
      .where(eq(users.id, id));

    return this.findById(id);
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async findManagedByEmail(email: string): Promise<ManagedUser | null> {
    const [row] = await this.selectManaged()
      .where(sql`lower(${users.email}) = ${email.toLowerCase()}`)
      .limit(1);

    return row ?? null;
  }

  async findManagedByNickname(nickname: string): Promise<ManagedUser | null> {
    const [row] = await this.selectManaged()
      .where(sql`lower(${users.nickname}) = lower(${nickname})`)
      .limit(1);

    return row ?? null;
  }

  async listAdmins(): Promise<ManagedUser[]> {
    return this.selectManaged()
      .where(eq(users.admin, true))
      .orderBy(sql`lower(${users.nickname})`);
  }

  async setAdmin(id: string, admin: boolean): Promise<void> {
    await this.db
      .update(users)
      .set({ admin, updatedAt: new Date() })
      .where(eq(users.id, id));
  }

  async findBot(
    id: string,
  ): Promise<{ id: string; nickname: string; url: string } | null> {
    const [row] = await this.db
      .select({
        id: users.id,
        nickname: users.nickname,
        url: users.botUrl,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!row?.url) {
      return null;
    }

    return { id: row.id, nickname: row.nickname, url: row.url };
  }

  async deleteBot(id: string): Promise<boolean> {
    const [bot] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, id), sql`${users.botUrl} is not null`))
      .limit(1);

    await this.db.delete(sessions).where(eq(sessions.userId, id));

    if (!bot) {
      return false;
    }

    await this.db.delete(users).where(eq(users.id, id));

    return true;
  }

  async listBots(): Promise<
    Array<{ id: string; nickname: string; url: string }>
  > {
    const rows = await this.db
      .select({
        id: users.id,
        nickname: users.nickname,
        url: users.botUrl,
      })
      .from(users)
      .where(sql`${users.botUrl} is not null`)
      .orderBy(sql`lower(${users.nickname})`);

    return rows.flatMap((row) =>
      row.url ? [{ id: row.id, nickname: row.nickname, url: row.url }] : [],
    );
  }

  async grantAdminByEmail(email: string): Promise<void> {
    await this.db
      .update(users)
      .set({ admin: true, updatedAt: new Date() })
      .where(
        and(
          sql`lower(${users.email}) = ${email.toLowerCase()}`,
          eq(users.admin, false),
        ),
      );
  }

  async linkIdentity(
    userId: string,
    provider: string,
    subject: string,
  ): Promise<void> {
    try {
      await this.db.insert(identities).values({ provider, subject, userId });
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          'This Google account belongs to another player',
        );
      }

      throw error;
    }
  }

  private selectAccount() {
    return this.db
      .select({
        id: users.id,
        email: users.email,
        emailVerified: users.emailVerified,
        nickname: users.nickname,
        bio: users.bio,
        avatarUrl: users.avatarUrl,
        passwordHash: users.passwordHash,
        admin: users.admin,
        createdAt: users.createdAt,
        googleSubject: identities.subject,
      })
      .from(users)
      .leftJoin(
        identities,
        and(eq(identities.userId, users.id), eq(identities.provider, 'google')),
      );
  }

  private selectManaged() {
    return this.db
      .select({
        id: users.id,
        email: users.email,
        nickname: users.nickname,
        admin: users.admin,
      })
      .from(users);
  }
}

function toView(row: AccountRow): AccountView {
  return {
    ...toUser(row),
    bio: row.bio,
    avatarUrl: row.avatarUrl,
    hasPassword: row.passwordHash !== null,
    googleConnected: row.googleSubject !== null,
    createdAt: row.createdAt,
  };
}

function toUser(row: {
  id: string;
  email: string;
  emailVerified: boolean;
  nickname: string;
  admin: boolean;
}): AccountUser {
  return {
    id: row.id,
    email: row.email,
    emailVerified: row.emailVerified,
    nickname: row.nickname,
    admin: row.admin,
  };
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  if ('code' in error && error.code === '23505') {
    return true;
  }

  if ('cause' in error) {
    return isUniqueViolation(error.cause);
  }

  return false;
}
