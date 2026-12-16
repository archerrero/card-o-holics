import {
  boolean,
  index,
  mysqlTable,
  primaryKey,
  text,
  uniqueIndex,
} from 'drizzle-orm/mysql-core';
import { at, id, label, lowerColumn, token } from '../../../infrastructure/database/columns.js';

export const users = mysqlTable(
  'users',
  {
    id: id('id').primaryKey(),
    email: token('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    passwordHash: text('password_hash'),
    nickname: label('nickname').notNull(),
    nicknameLower: label('nickname_lower').generatedAlwaysAs(
      () => lowerColumn('nickname'),
      { mode: 'stored' },
    ),
    bio: text('bio'),
    avatarUrl: text('avatar_url'),
    admin: boolean('admin').notNull().default(false),
    botUrl: text('bot_url'),
    createdAt: at('created_at').notNull(),
    updatedAt: at('updated_at').notNull(),
  },
  (table) => [uniqueIndex('users_nickname_lower_idx').on(table.nicknameLower)],
);

export const identities = mysqlTable(
  'identities',
  {
    provider: label('provider').notNull(),
    subject: token('subject').notNull(),
    userId: id('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.provider, table.subject] }),
    index('identities_user_id_idx').on(table.userId),
  ],
);
