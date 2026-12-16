import { defineConfig } from 'vitest/config';

const databaseUrl =
  process.env.DATABASE_URL ??
  'mysql://cardoholics:cardoholics@127.0.0.1:3308/cardoholics';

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
