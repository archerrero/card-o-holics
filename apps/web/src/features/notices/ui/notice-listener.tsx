import { useMutation, useQuery } from '@apollo/client/react';
import { useEffect } from 'react';
import { useAccount } from '@entities/account';
import { NoticesDocument, SeeNoticesDocument } from '@shared/api';
import { notify } from '@shared/ui';

const toasted = new Set<string>();

export function NoticeListener() {
  const account = useAccount();
  const signedIn = account.status === 'ready' && account.account !== null;
  const notices = useQuery(NoticesDocument, {
    skip: !signedIn,
    pollInterval: signedIn ? 10000 : 0,
    fetchPolicy: 'network-only',
  });
  const [seeNotices] = useMutation(SeeNoticesDocument);
  const incoming = notices.data?.notices;

  useEffect(() => {
    if (!incoming || incoming.length === 0) {
      return;
    }

    const fresh = incoming.filter((notice) => !toasted.has(notice.id));

    if (fresh.length === 0) {
      return;
    }

    for (const notice of fresh) {
      toasted.add(notice.id);
      notify(notice.body);
    }

    seeNotices({
      variables: { ids: fresh.map((notice) => notice.id) },
    }).catch(() => {
      return undefined;
    });
  }, [incoming, seeNotices]);

  return null;
}
