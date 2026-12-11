const configuredUrl = import.meta.env.VITE_GRAPHQL_URL;

export const graphqlUrl =
  typeof configuredUrl === 'string' && configuredUrl.length > 0
    ? configuredUrl
    : '/graphql';
