import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/mysql2';
import * as schema from './schema.js';

export function databaseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    throw new Error('DATABASE_URL is required');
  }

  const url = new URL(trimmed);
  if (url.hostname === 'localhost') {
    url.hostname = '127.0.0.1';
  }

  return url.toString();
}

export function createDatabaseOptions(config: ConfigService) {
  const connection = databaseUrl(config.getOrThrow<string>('DATABASE_URL'));

  return {
    drizzle,
    connection,
    schema,
    mode: 'default' as const,
  };
}
