import { apiUrl } from '@shared/config';
import { readResponseError } from './error-message.ts';

export async function postJson(path: string, body: unknown): Promise<void> {
  const response = await fetch(apiUrl(path), {
    method: 'POST',
    credentials: 'include',
    cache: 'no-store',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(await readResponseError(response, 'Request failed'));
  }
}
