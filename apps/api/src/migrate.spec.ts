import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMigrateCommand, migrationsFolder } from './migrate.js';

describe('migrationsFolder', () => {
  it('uses the drizzle directory next to the api package', () => {
    expect(migrationsFolder(import.meta.url)).toBe(
      join(dirname(fileURLToPath(import.meta.url)), '../drizzle'),
    );
  });
});

describe('isMigrateCommand', () => {
  it('runs when node starts this file', () => {
    expect(isMigrateCommand(fileURLToPath(import.meta.url), import.meta.url)).toBe(true);
  });

  it('stays quiet when the test runner imports it', () => {
    expect(isMigrateCommand(undefined, import.meta.url)).toBe(false);
    expect(isMigrateCommand('vitest', import.meta.url)).toBe(false);
  });
});
