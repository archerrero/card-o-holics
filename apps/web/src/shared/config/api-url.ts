import { graphqlUrl } from './graphql-url.ts';

export function apiUrl(path: string): string {
  if (
    !graphqlUrl.startsWith('http://') &&
    !graphqlUrl.startsWith('https://')
  ) {
    return path;
  }

  return new URL(path, new URL(graphqlUrl).origin).href;
}
