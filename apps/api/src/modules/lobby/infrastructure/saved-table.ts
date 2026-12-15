import { boolean, integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

export const savedTables = pgTable('saved_tables', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull(),
  name: text('name').notNull(),
  code: text('code').notNull().unique(),
  gameId: text('game_id').notNull(),
  seatCount: integer('seat_count').notNull(),
  listed: boolean('listed').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
    .notNull()
    .$defaultFn(() => new Date()),
});
