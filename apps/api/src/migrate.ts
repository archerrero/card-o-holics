import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { databaseUrl } from './infrastructure/database/database.options.js';
import { drizzle } from 'drizzle-orm/mysql2';
import { migrate } from 'drizzle-orm/mysql2/migrator';
import mysql from 'mysql2/promise';

export function migrationsFolder(moduleUrl: string): string {
  return resolve(dirname(fileURLToPath(moduleUrl)), '../drizzle');
}

export function isMigrateCommand(entry: string | undefined, moduleUrl: string): boolean {
  if (entry === undefined || entry.length === 0) {
    return false;
  }

  return moduleUrl === pathToFileURL(resolve(entry)).href;
}

export async function applyMigrations(connection: string, moduleUrl: string): Promise<void> {
  const pool = mysql.createPool(databaseUrl(connection));

  try {
    await migrate(drizzle(pool), { migrationsFolder: migrationsFolder(moduleUrl) });
  } finally {
    await pool.end();
  }
}

if (isMigrateCommand(process.argv[1], import.meta.url)) {
  const databaseUrl = process.env.DATABASE_URL?.trim() ?? '';

  if (databaseUrl.length === 0) {
    console.error('DATABASE_URL is required');
    process.exit(1);
  }

  try {
    await applyMigrations(databaseUrl, import.meta.url);
  } catch (error: unknown) {
    console.error(error);
    process.exit(1);
  }
}
