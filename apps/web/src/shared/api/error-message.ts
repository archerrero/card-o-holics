export function errorText(error: unknown, fallback: string): string {
  if (error instanceof Error) {
    const message = error.message.trim();

    if (message === 'Failed to fetch') {
      return 'The server is not responding.';
    }

    if (message.length > 0) {
      return message;
    }
  }

  return fallback;
}

export async function readResponseError(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const body: unknown = await response.json();

    if (typeof body === 'object' && body !== null && 'message' in body) {
      const message = body.message;

      if (typeof message === 'string' && message.trim().length > 0) {
        return message;
      }

      if (Array.isArray(message) && typeof message[0] === 'string') {
        return message[0];
      }
    }
  } catch {
    return fallback;
  }

  return fallback;
}
