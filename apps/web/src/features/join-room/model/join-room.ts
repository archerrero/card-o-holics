export type JoinRoomResult =
  | { status: 'invalid'; message: string }
  | { status: 'not-connected'; code: string };

const inviteCodePattern = /^[A-Z0-9]{6}$/;

export function normalizeInviteCode(rawCode: string): string {
  return rawCode
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 6);
}

/** Checks the code. Entering the room comes next. */
export function joinRoom(rawCode: string): JoinRoomResult {
  const code = rawCode.trim().toUpperCase();

  if (!code) {
    return { status: 'invalid', message: 'Enter an invitation code.' };
  }

  if (!inviteCodePattern.test(code)) {
    return {
      status: 'invalid',
      message: 'Invitation codes are 6 letters or numbers.',
    };
  }

  return { status: 'not-connected', code };
}
