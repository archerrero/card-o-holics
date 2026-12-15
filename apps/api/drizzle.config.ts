import { defineConfig } from 'drizzle-kit';

const url = process.env.DATABASE_URL?.trim();

if (url === undefined || url.length === 0) {
  throw new Error('DATABASE_URL is required');
}

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/infrastructure/database/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url,
  },
});
