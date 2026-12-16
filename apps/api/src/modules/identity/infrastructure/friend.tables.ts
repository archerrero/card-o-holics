import { index, mysqlTable, primaryKey, text } from 'drizzle-orm/mysql-core';
import { at, id, label } from '../../../infrastructure/database/columns.js';
import { users } from './account.tables.js';

export const friendships = mysqlTable(
  'friendships',
  {
    requesterId: id('requester_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    addresseeId: id('addressee_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    status: label('status').notNull(),
    createdAt: at('created_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.requesterId, table.addresseeId] }),
    index('friendships_addressee_id_idx').on(table.addresseeId),
  ],
);

export const recentPlayers = mysqlTable(
  'recent_players',
  {
    userId: id('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    otherId: id('other_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    playedAt: at('played_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.otherId] }),
    index('recent_players_user_id_idx').on(table.userId),
  ],
);

export const notices = mysqlTable(
  'notices',
  {
    id: id('id').primaryKey(),
    userId: id('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: label('kind').notNull(),
    body: text('body').notNull(),
    createdAt: at('created_at').notNull(),
    seenAt: at('seen_at'),
  },
  (table) => [index('notices_user_id_idx').on(table.userId)],
);
