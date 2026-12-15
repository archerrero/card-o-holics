import { join } from 'node:path';
import {
  graphqlIntrospectionEnabled,
  graphqlSchemaFile,
} from './graphql-schema-file.js';

describe('graphqlSchemaFile', () => {
  it('writes the schema into the project during development', () => {
    expect(graphqlSchemaFile({})).toBe(join(process.cwd(), 'schema.graphql'));
  });

  it('uses the runtime directory when the service sets one', () => {
    expect(
      graphqlSchemaFile({
        GRAPHQL_SCHEMA_FILE: '/run/card-o-holics/schema.graphql',
      }),
    ).toBe('/run/card-o-holics/schema.graphql');
  });

  it('ignores a blank runtime path', () => {
    expect(graphqlSchemaFile({ GRAPHQL_SCHEMA_FILE: '   ' })).toBe(
      join(process.cwd(), 'schema.graphql'),
    );
  });
});

describe('graphqlIntrospectionEnabled', () => {
  it('stays available outside production', () => {
    expect(graphqlIntrospectionEnabled({})).toBe(true);
  });

  it('turns off in production', () => {
    expect(graphqlIntrospectionEnabled({ NODE_ENV: 'production' })).toBe(false);
  });
});
