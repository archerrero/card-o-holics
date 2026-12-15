import { apiUrl } from '@shared/config';

export type GooglePopupResult =
  | { status: 'success' }
  | { status: 'closed' }
  | { status: 'blocked' }
  | { status: 'error'; error: string };

type GooglePopupMessage = {
  source: 'card-o-holics-google';
  status: 'success' | 'error';
  error?: string;
};

export function openGooglePopup(link: boolean): Promise<GooglePopupResult> {
  const params = new URLSearchParams({ redirectTo: '/account/google' });

  if (link) {
    params.set('link', 'true');
  }

  const popup = window.open(
    apiUrl(`/auth/oidc/google/login?${params.toString()}`),
    'cardoholics-google',
    'popup,width=480,height=720',
  );

  if (!popup) {
    return Promise.resolve({ status: 'blocked' });
  }

  return new Promise((resolve) => {
    let settled = false;

    function finish(result: GooglePopupResult) {
      if (settled) {
        return;
      }

      settled = true;
      window.removeEventListener('message', onMessage);
      window.clearInterval(timer);
      resolve(result);
    }

    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin || event.source !== popup) {
        return;
      }

      if (!isGoogleMessage(event.data)) {
        return;
      }

      finish(
        event.data.status === 'error'
          ? {
              status: 'error',
              error: event.data.error ?? 'Google sign-in failed',
            }
          : { status: 'success' },
      );
    }

    const timer = window.setInterval(() => {
      if (popup.closed) {
        finish({ status: 'closed' });
      }
    }, 400);

    window.addEventListener('message', onMessage);
  });
}

function isGoogleMessage(data: unknown): data is GooglePopupMessage {
  if (typeof data !== 'object' || data === null) {
    return false;
  }

  if (!('source' in data) || data.source !== 'card-o-holics-google') {
    return false;
  }

  if (!('status' in data)) {
    return false;
  }

  return data.status === 'success' || data.status === 'error';
}
