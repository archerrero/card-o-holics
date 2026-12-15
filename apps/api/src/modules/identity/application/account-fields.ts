export class AccountFieldError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AccountFieldError';
  }
}

const NICKNAME =
  /^[\p{L}\p{N}][\p{L}\p{N} '_-]{0,22}[\p{L}\p{N}]$/u;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AVATAR_DATA =
  /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

const GOOGLE_PICTURE =
  /^https:\/\/(?:[a-z0-9-]+\.)*googleusercontent\.com\/\S+$/i;

const MAX_AVATAR_LENGTH = 120_000;

export function parseEmail(value: string): string {
  const email = value.normalize('NFC').trim().toLowerCase();

  if (email.length > 254 || !EMAIL.test(email)) {
    throw new AccountFieldError('Enter a valid email address.');
  }

  return email;
}

export function parsePassword(value: string): string {
  if (value.length < 8 || value.length > 128) {
    throw new AccountFieldError('Use a password between 8 and 128 characters.');
  }

  return value;
}

export function parseNickname(value: string): string {
  const nickname = value.normalize('NFC').trim().replace(/\s+/g, ' ');

  if (!NICKNAME.test(nickname)) {
    throw new AccountFieldError(
      'Nicknames are 2–24 letters, numbers, spaces, apostrophes, or hyphens.',
    );
  }

  return nickname;
}

export function parseBio(value: string | null): string | null {
  if (value === null) {
    return null;
  }

  const bio = value.normalize('NFC').trim().replace(/\s+/g, ' ');

  if (bio.length === 0) {
    return null;
  }

  if (bio.length > 160) {
    throw new AccountFieldError('Keep the bio to 160 characters.');
  }

  return bio;
}

export function parseAvatarUpdate(
  value: string | null | undefined,
  current: string | null,
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null || value.trim() === '') {
    return null;
  }

  if (current !== null && value === current) {
    return current;
  }

  if (value.length > MAX_AVATAR_LENGTH || !AVATAR_DATA.test(value)) {
    throw new AccountFieldError('Use a JPEG, PNG, or WebP image under 100 KB.');
  }

  return value;
}

export function googlePicture(value: string | undefined): string | null {
  if (value === undefined || value.length > 2000) {
    return null;
  }

  return GOOGLE_PICTURE.test(value) ? value : null;
}

export function nicknameFromGoogle(
  name: string | undefined,
  email: string,
): string {
  const source = (name?.trim() || email.split('@')[0] || 'Player').normalize(
    'NFC',
  );
  const cleaned = source
    .replace(/[^\p{L}\p{N} '_-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 24)
    .replace(/[\s'_-]+$/u, '');

  if (isNickname(cleaned)) {
    return cleaned;
  }

  const compact = cleaned.replace(/[^\p{L}\p{N}]+/gu, '').slice(0, 24);

  if (isNickname(compact)) {
    return compact;
  }

  return 'Player';
}

export async function chooseNickname(
  base: string,
  isTaken: (nickname: string) => Promise<boolean>,
): Promise<string> {
  const root = isNickname(base) ? base : 'Player';

  if (!(await isTaken(root))) {
    return root;
  }

  for (let suffix = 2; suffix < 100; suffix += 1) {
    const tail = ` ${suffix}`;
    const candidate = `${root.slice(0, 24 - tail.length).trimEnd()}${tail}`;

    if (isNickname(candidate) && !(await isTaken(candidate))) {
      return candidate;
    }
  }

  throw new AccountFieldError('Could not choose a nickname.');
}

function isNickname(value: string): boolean {
  return NICKNAME.test(value);
}
