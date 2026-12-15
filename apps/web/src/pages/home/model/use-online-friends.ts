import { useQuery } from '@apollo/client/react';
import { useAccount } from '@entities/account';
import { friendsPollMs, type Friend } from '@entities/friend';
import { errorText, FriendsDocument } from '@shared/api';
import type { Loadable } from './loadable.ts';

/** Friends from the account, with live online status. */
export function useOnlineFriends(): Loadable<Friend> {
  const account = useAccount();
  const signedIn = account.status === 'ready' && account.account !== null;
  const board = useQuery(FriendsDocument, {
    skip: !signedIn,
    fetchPolicy: 'cache-and-network',
    pollInterval: signedIn ? friendsPollMs : 0,
  });

  if (account.status === 'loading') {
    return { status: 'loading' };
  }

  if (!signedIn) {
    return { status: 'ready', items: [] };
  }

  if (board.loading && !board.data) {
    return { status: 'loading' };
  }

  if (board.error && !board.data) {
    return {
      status: 'error',
      message: errorText(board.error, 'Could not load friends'),
    };
  }

  return {
    status: 'ready',
    items: (board.data?.friends.friends ?? [])
      .map((person) => ({
        id: person.id,
        name: person.nickname,
        online: person.online,
      }))
      .sort(
        (left, right) =>
          Number(right.online) - Number(left.online) ||
          left.name.localeCompare(right.name),
      ),
  };
}
