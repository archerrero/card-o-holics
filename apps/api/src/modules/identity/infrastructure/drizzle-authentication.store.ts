import { Injectable } from '@nestjs/common';
import {
  AuthenticationStorage,
  type OidcStateStore,
  type OidcTransaction,
  type SessionRecord,
  type SessionStore,
} from '@nestjs/authentication';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, lt, lte } from 'drizzle-orm';
import type { Database } from '../../../infrastructure/database/database.js';
import { oidcLogins, sessions } from './auth.tables.js';

const MAX_PENDING_LOGINS = 100_000;

@Injectable()
export class DrizzleAuthenticationStore implements SessionStore, OidcStateStore {
  constructor(
    @InjectDrizzle() private readonly db: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({
      sessions: this,
      oidcStates: this,
    });
  }

  async getSession(id: string): Promise<SessionRecord | undefined> {
    const [row] = await this.db
      .select()
      .from(sessions)
      .where(eq(sessions.id, id));

    return row ? toSession(row) : undefined;
  }

  async createSession(record: SessionRecord): Promise<void> {
    await this.db.insert(sessions).values({
      id: record.id,
      userId: record.userId,
      createdAt: record.createdAt,
      expiresAt: record.expiresAt,
      lastActiveAt: record.lastActiveAt,
      mfa: record.mfa ?? null,
      metadata: record.metadata ?? null,
    });
    await this.db
      .delete(sessions)
      .where(lte(sessions.expiresAt, record.createdAt));
  }

  async touchSession(id: string, lastActiveAt: Date): Promise<void> {
    await this.db
      .update(sessions)
      .set({ lastActiveAt })
      .where(and(eq(sessions.id, id), lt(sessions.lastActiveAt, lastActiveAt)));
  }

  async deleteSession(id: string): Promise<boolean> {
    const [existing] = await this.db
      .select({ id: sessions.id })
      .from(sessions)
      .where(eq(sessions.id, id))
      .limit(1);

    if (!existing) {
      return false;
    }

    await this.db.delete(sessions).where(eq(sessions.id, id));

    return true;
  }

  async listUserSessions(userId: string): Promise<SessionRecord[]> {
    const rows = await this.db
      .select()
      .from(sessions)
      .where(eq(sessions.userId, userId));

    return rows.map(toSession);
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.userId, userId));
  }

  async saveOidcState({ link, ...login }: OidcTransaction): Promise<void> {
    await this.db.insert(oidcLogins).values({
      state: login.state,
      provider: login.provider,
      codeVerifier: login.codeVerifier,
      nonce: login.nonce ?? null,
      redirectTo: login.redirectTo ?? null,
      linkUserId: link?.userId ?? null,
      linkSessionId: link?.sessionId ?? null,
      createdAt: login.createdAt,
      expiresAt: login.expiresAt,
    });
    await this.trimOidc(login.createdAt);
  }

  async consumeOidcState(state: string): Promise<OidcTransaction | undefined> {
    const row = await this.db.transaction(async (tx) => {
      const [found] = await tx
        .select()
        .from(oidcLogins)
        .where(eq(oidcLogins.state, state))
        .for('update')
        .limit(1);

      if (!found) {
        return undefined;
      }

      await tx.delete(oidcLogins).where(eq(oidcLogins.state, state));

      return found;
    });

    if (!row) {
      return undefined;
    }

    const login: OidcTransaction = {
      state: row.state,
      provider: row.provider,
      codeVerifier: row.codeVerifier,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
    };

    if (row.nonce) {
      login.nonce = row.nonce;
    }

    if (row.redirectTo) {
      login.redirectTo = row.redirectTo;
    }

    if (row.linkUserId && row.linkSessionId) {
      login.link = { userId: row.linkUserId, sessionId: row.linkSessionId };
    }

    return login;
  }

  private async trimOidc(now: Date): Promise<void> {
    await this.db.delete(oidcLogins).where(lte(oidcLogins.expiresAt, now));
    const [cutoff] = await this.db
      .select({ expiresAt: oidcLogins.expiresAt })
      .from(oidcLogins)
      .orderBy(desc(oidcLogins.expiresAt))
      .limit(1)
      .offset(MAX_PENDING_LOGINS);

    if (cutoff) {
      await this.db
        .delete(oidcLogins)
        .where(lte(oidcLogins.expiresAt, cutoff.expiresAt));
    }
  }
}

function toSession(
  row: typeof sessions.$inferSelect,
): SessionRecord {
  const session: SessionRecord = {
    id: row.id,
    userId: row.userId,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    lastActiveAt: row.lastActiveAt,
  };

  if (row.mfa) {
    session.mfa = row.mfa;
  }

  if (row.metadata) {
    session.metadata = row.metadata;
  }

  return session;
}
