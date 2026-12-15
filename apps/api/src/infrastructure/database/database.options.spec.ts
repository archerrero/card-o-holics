import { ConfigService } from '@nestjs/config';
import { createDatabaseOptions } from './database.options.js';

const LOCAL_DATABASE_URL =
  'postgresql://cardoholics:cardoholics@localhost:5432/cardoholics';

function configWith(values: Record<string, string>): ConfigService {
  return new ConfigService(values);
}

describe('createDatabaseOptions', () => {
  it('uses DATABASE_URL as the connection string', () => {
    const options = createDatabaseOptions(
      configWith({ DATABASE_URL: LOCAL_DATABASE_URL }),
    );

    expect(options.connection).toBe(LOCAL_DATABASE_URL);
    expect(options.drizzle).toEqual(expect.any(Function));
  });

  it('rejects a missing DATABASE_URL', () => {
    const previous = process.env.DATABASE_URL;
    delete process.env.DATABASE_URL;

    try {
      expect(() => createDatabaseOptions(configWith({}))).toThrow(/DATABASE_URL/);
    } finally {
      if (previous === undefined) {
        delete process.env.DATABASE_URL;
      } else {
        process.env.DATABASE_URL = previous;
      }
    }
  });

  it('rejects a blank DATABASE_URL', () => {
    expect(() =>
      createDatabaseOptions(configWith({ DATABASE_URL: '   ' })),
    ).toThrow(/DATABASE_URL/);
  });
});
