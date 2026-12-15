import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { Database } from '../../../infrastructure/database/database.js';
import { savedTables } from '../infrastructure/saved-table.js';
import { playableGameId, type PlayableGameId } from './playable-game.js';

export type SavedTable = {
  id: string;
  ownerId: string;
  name: string;
  code: string;
  gameId: PlayableGameId;
  seatCount: number;
  listed: boolean;
};

@Injectable()
export class SavedRoomsRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async list(): Promise<SavedTable[]> {
    const rows = await this.db.select().from(savedTables);

    return rows.map((row) => ({
      id: row.id,
      ownerId: row.ownerId,
      name: row.name,
      code: row.code,
      gameId: playableGameId(row.gameId),
      seatCount: row.seatCount,
      listed: row.listed,
    }));
  }

  async save(table: SavedTable): Promise<void> {
    await this.db
      .insert(savedTables)
      .values({ ...table, createdAt: new Date() })
      .onConflictDoUpdate({
        target: savedTables.id,
        set: {
          name: table.name,
          seatCount: table.seatCount,
          listed: table.listed,
        },
      });
  }
}
