import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import {
  AccountFieldError,
  parseEmail,
  parseNickname,
  parsePassword,
} from './account-fields.js';
import {
  AccountsRepository,
  type AccountUser,
} from './accounts.repository.js';

@Injectable()
export class CredentialsService {
  constructor(
    private readonly accounts: AccountsRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async register(body: unknown): Promise<AccountUser> {
    const input = readSignUp(body);

    if (await this.accounts.findByEmail(input.email)) {
      throw new ConflictException('Email already registered');
    }

    if (await this.accounts.isNicknameTaken(input.nickname)) {
      throw new ConflictException('That nickname is taken');
    }

    const account = await this.accounts.create({
      email: input.email,
      emailVerified: false,
      passwordHash: await this.passwordHasher.hash(input.password),
      nickname: input.nickname,
      bio: null,
      avatarUrl: null,
    });

    return {
      id: account.id,
      email: account.email,
      emailVerified: account.emailVerified,
      nickname: account.nickname,
      admin: account.admin,
    };
  }

  async verify(body: unknown): Promise<AccountUser | null> {
    const emailRaw = readString(body, 'email') ?? '';
    const password = readString(body, 'password') ?? '';
    const email = emailOrEmpty(emailRaw);
    const found = email ? await this.accounts.findCredentials(email) : null;
    const valid = await this.passwordHasher.verify(
      password,
      found?.passwordHash,
    );

    if (!valid || !found?.passwordHash) {
      return null;
    }

    if (this.passwordHasher.needsRehash(found.passwordHash)) {
      await this.accounts.updatePasswordHash(
        found.user.id,
        await this.passwordHasher.hash(password),
      );
    }

    return found.user;
  }

  async changePassword(userId: string, body: unknown): Promise<void> {
    const nextRaw = readString(body, 'nextPassword');

    if (nextRaw === undefined) {
      throw new BadRequestException('Enter a new password.');
    }

    const nextPassword = readField(() => parsePassword(nextRaw));
    const currentHash = await this.accounts.findPasswordHash(userId);

    if (currentHash === undefined) {
      throw new UnauthorizedException();
    }

    if (currentHash !== null) {
      const currentPassword = readString(body, 'currentPassword') ?? '';
      const valid = await this.passwordHasher.verify(
        currentPassword,
        currentHash,
      );

      if (!valid) {
        throw new UnauthorizedException('Current password is wrong');
      }
    }

    await this.accounts.updatePasswordHash(
      userId,
      await this.passwordHasher.hash(nextPassword),
    );
  }
}

function readSignUp(body: unknown): {
  email: string;
  password: string;
  nickname: string;
} {
  const email = readString(body, 'email');
  const password = readString(body, 'password');
  const nickname = readString(body, 'nickname');

  if (
    email === undefined ||
    password === undefined ||
    nickname === undefined
  ) {
    throw new BadRequestException(
      'Enter your email, password, and nickname.',
    );
  }

  return {
    email: readField(() => parseEmail(email)),
    password: readField(() => parsePassword(password)),
    nickname: readField(() => parseNickname(nickname)),
  };
}

function emailOrEmpty(value: string): string {
  try {
    return parseEmail(value);
  } catch (error: unknown) {
    if (error instanceof AccountFieldError) {
      return '';
    }

    throw error;
  }
}

function readField<T>(read: () => T): T {
  try {
    return read();
  } catch (error: unknown) {
    if (error instanceof AccountFieldError) {
      throw new BadRequestException(error.message);
    }

    throw error;
  }
}

function readString(body: unknown, key: string): string | undefined {
  if (typeof body !== 'object' || body === null || !(key in body)) {
    return undefined;
  }

  const value = (body as Record<string, unknown>)[key];

  return typeof value === 'string' ? value : undefined;
}
