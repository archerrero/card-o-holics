import { useQuery } from '@apollo/client/react';
import { errorText, MeDocument, type MeQuery } from '@shared/api';

export type Account = NonNullable<MeQuery['me']>;

type AccountState =
  | { status: 'loading'; refetch: () => Promise<unknown> }
  | { status: 'error'; message: string; refetch: () => Promise<unknown> }
  | {
      status: 'ready';
      account: Account | null;
      refetch: () => Promise<unknown>;
    };

export function useAccount(): AccountState {
  const query = useQuery(MeDocument);
  const refetch = () => query.refetch();

  if (query.loading && !query.data) {
    return { status: 'loading', refetch };
  }

  if (query.error && !query.data) {
    return {
      status: 'error',
      message: errorText(query.error, 'Could not load your account'),
      refetch,
    };
  }

  return {
    status: 'ready',
    account: query.data?.me ?? null,
    refetch,
  };
}
