import { useMutation } from '@apollo/client/react';
import { useEffect, useRef } from 'react';
import { useAccount } from '@entities/account';
import { HeartbeatDocument } from '@shared/api';
import { graphqlUrl } from '@shared/config';

/** Shorter than the server's online window, so one missed beat still counts. */
const heartbeatMs = 20_000;
const generationKey = 'card-o-holics.presence';

export function PresencePulse() {
  const account = useAccount();
  const signedIn = account.status === 'ready' && account.account !== null;
  const signedOut = account.status === 'ready' && account.account === null;
  const [heartbeat] = useMutation(HeartbeatDocument);
  const wasSignedIn = useRef(false);
  const generationRef = useRef(0);

  useEffect(() => {
    if (!signedIn) {
      if (signedOut && wasSignedIn.current) {
        wasSignedIn.current = false;
        sendLeave(generationRef.current);
        generationRef.current = 0;
      }

      return;
    }

    wasSignedIn.current = true;

    const beat = () => {
      heartbeat({ variables: { online: true, generation: null } })
        .then((result) => {
          const generation = result.data?.heartbeat ?? 0;

          if (generation > 0) {
            generationRef.current = generation;
            sessionStorage.setItem(generationKey, String(generation));
          }
        })
        .catch(() => {
          return undefined;
        });
    };

    beat();
    const timer = window.setInterval(beat, heartbeatMs);

    const onPageHide = () => {
      sendLeave(generationRef.current);
    };

    window.addEventListener('pagehide', onPageHide);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', onPageHide);
    };
  }, [heartbeat, signedIn, signedOut]);

  return null;
}

function sendLeave(generation: number): void {
  if (!Number.isInteger(generation) || generation <= 0) {
    return;
  }

  const stored = Number(sessionStorage.getItem(generationKey));

  if (stored !== generation) {
    return;
  }

  sessionStorage.removeItem(generationKey);
  fetch(graphqlUrl, {
    method: 'POST',
    credentials: 'include',
    keepalive: true,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      query:
        'mutation Heartbeat($online: Boolean!, $generation: Int) { heartbeat(online: $online, generation: $generation) }',
      variables: { online: false, generation },
    }),
  }).catch(() => {
    return undefined;
  });
}
