import {
  index,
  json,
  mysqlEnum,
  mysqlTable,
  text,
} from 'drizzle-orm/mysql-core';
import { at, id, label, token } from '../../../infrastructure/database/columns.js';

export const sessions = mysqlTable(
  'sessions',
  {
    id: token('id').primaryKey(),
    userId: id('user_id').notNull(),
    createdAt: at('created_at').notNull(),
    expiresAt: at('expires_at').notNull(),
    lastActiveAt: at('last_active_at').notNull(),
    mfa: mysqlEnum('mfa', ['pending', 'verified']),
    metadata: json('metadata').$type<Record<string, unknown>>(),
  },
  (table) => [
    index('sessions_user_id_idx').on(table.userId),
    index('sessions_expires_at_idx').on(table.expiresAt),
  ],
);

export const oidcLogins = mysqlTable(
  'oidc_logins',
  {
    state: token('state').primaryKey(),
    provider: label('provider').notNull(),
    codeVerifier: token('code_verifier').notNull(),
    nonce: text('nonce'),
    redirectTo: text('redirect_to'),
    linkUserId: id('link_user_id'),
    linkSessionId: token('link_session_id'),
    createdAt: at('created_at').notNull(),
    expiresAt: at('expires_at').notNull(),
  },
  (table) => [index('oidc_logins_expires_at_idx').on(table.expiresAt)],
);
