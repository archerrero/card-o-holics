import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AccountFieldError, parseAvatarUpdate, parseBio, parseNickname } from './account-fields.js';
import {
  AccountsRepository,
  type AccountView,
} from './accounts.repository.js';

export type ProfileInput = {
  nickname: string;
  bio?: string | null;
  avatarUrl?: string | null;
};

@Injectable()
export class AccountProfileService {
  constructor(private readonly accounts: AccountsRepository) {}

  async update(userId: string, input: ProfileInput): Promise<AccountView> {
    const current = await this.accounts.findById(userId);

    if (!current) {
      throw new UnauthorizedException();
    }

    const nickname = readField(() => parseNickname(input.nickname));
    const bio =
      input.bio === undefined
        ? current.bio
        : readField(() => parseBio(input.bio ?? null));
    const avatarUpdate = readField(() =>
      parseAvatarUpdate(input.avatarUrl, current.avatarUrl),
    );
    const avatarUrl =
      avatarUpdate === undefined ? current.avatarUrl : avatarUpdate;

    if (
      nickname !== current.nickname &&
      (await this.accounts.isNicknameTaken(nickname, userId))
    ) {
      throw new ConflictException('That nickname is taken');
    }

    const updated = await this.accounts.updateProfile(userId, {
      nickname,
      bio,
      avatarUrl,
    });

    if (!updated) {
      throw new UnauthorizedException();
    }

    return updated;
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
