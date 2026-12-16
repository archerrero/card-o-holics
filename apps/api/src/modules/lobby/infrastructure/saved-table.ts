import { boolean, int, mysqlTable } from 'drizzle-orm/mysql-core';
import { at, id, label } from '../../../infrastructure/database/columns.js';

export const savedTables = mysqlTable('saved_tables', {
  id: id('id').primaryKey(),
  ownerId: id('owner_id').notNull(),
  name: label('name').notNull(),
  code: label('code').notNull().unique(),
  gameId: label('game_id').notNull(),
  seatCount: int('seat_count').notNull(),
  listed: boolean('listed').notNull(),
  createdAt: at('created_at')
    .notNull()
    .$defaultFn(() => new Date()),
});
