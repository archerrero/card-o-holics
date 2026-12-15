import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';
import { graphqlUrl } from '@shared/config';

export const apolloClient = new ApolloClient({
  link: new HttpLink({ uri: graphqlUrl, credentials: 'include' }),
  cache: new InMemoryCache(),
});
