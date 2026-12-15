import { join } from 'node:path';

export function graphqlSchemaFile(env: NodeJS.ProcessEnv = process.env): string {
  const configured = env.GRAPHQL_SCHEMA_FILE?.trim();
  if (configured) {
    return configured;
  }

  return join(process.cwd(), 'schema.graphql');
}

export function graphqlIntrospectionEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== 'production';
}
