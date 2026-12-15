import { defineConfig } from 'vitest/config';

const databaseUrl =
  process.env.DATABASE_URL ??
  'postgresql://cardoholics:cardoholics@localhost:5432/cardoholics';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    env: {
      DATABASE_URL: databaseUrl,
    },
  },
});
