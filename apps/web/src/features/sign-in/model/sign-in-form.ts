const NICKNAME =
  /^[\p{L}\p{N}][\p{L}\p{N} '_-]{0,22}[\p{L}\p{N}]$/u;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function signInError(email: string, password: string): string | null {
  if (email.trim().length === 0 || password.length === 0) {
    return 'Enter your email and password.';
  }

  if (!EMAIL.test(email.trim())) {
    return 'Enter a valid email address.';
  }

  return null;
}

export function signUpError(
  email: string,
  password: string,
  nickname: string,
): string | null {
  const emailError = signInError(email, password);

  if (emailError === 'Enter your email and password.') {
    return 'Enter your email, password, and nickname.';
  }

  if (emailError) {
    return emailError;
  }

  if (password.length < 8 || password.length > 128) {
    return 'Use a password between 8 and 128 characters.';
  }

  const name = nickname.trim().replace(/\s+/g, ' ');

  if (!NICKNAME.test(name)) {
    return 'Nicknames are 2–24 letters, numbers, spaces, apostrophes, or hyphens.';
  }

  return null;
}
