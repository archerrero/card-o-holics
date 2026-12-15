import { ConfigService } from '@nestjs/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';

export function createDatabaseOptions(config: ConfigService) {
  const connection = config.getOrThrow<string>('DATABASE_URL').trim();

  if (connection.length === 0) {
    throw new Error('DATABASE_URL is required');
  }

  return {
    drizzle,
    connection,
    schema,
  };
}
