import { ConflictException, ForbiddenException } from '@nestjs/common';
import {
  AuthenticationRegistry,
  OidcAccountResolver,
  type OAuthTokens,
  type OidcProfile,
  type OidcResolveContext,
} from '@nestjs/authentication';
import {
  AccountFieldError,
  chooseNickname,
  googlePicture,
  nicknameFromGoogle,
  parseEmail,
} from './account-fields.js';
import {
  AccountsRepository,
  type AccountView,
} from './accounts.repository.js';

export class AccountLinker extends OidcAccountResolver {
  constructor(
    private readonly accounts: AccountsRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('oidc', this);
  }

  async resolveUser(
    profile: OidcProfile,
    _tokens: OAuthTokens,
    { linkTo }: OidcResolveContext,
  ): Promise<AccountView | null> {
    const linked = await this.accounts.findByIdentity(
      profile.provider,
      profile.subject,
    );

    if (linkTo) {
      if (linked && linked.id !== linkTo.id) {
        throw new ConflictException(
          'This Google account belongs to another player',
        );
      }

      if (!linked) {
        await this.accounts.linkIdentity(
          linkTo.id,
          profile.provider,
          profile.subject,
        );
      }

      return this.accounts.findById(linkTo.id);
    }

    if (linked) {
      return linked;
    }

    const email = verifiedEmail(profile);

    if (!email) {
      return null;
    }

    const existing = await this.accounts.findByEmail(email);

    if (existing) {
      if (!existing.emailVerified) {
        throw new ForbiddenException(
          'Sign in with your password, then connect Google from your account',
        );
      }

      await this.accounts.linkIdentity(
        existing.id,
        profile.provider,
        profile.subject,
      );

      return this.accounts.findById(existing.id);
    }

    const nickname = await chooseNickname(
      nicknameFromGoogle(profile.name, email),
      (candidate) => this.accounts.isNicknameTaken(candidate),
    );
    const created = await this.accounts.create({
      email,
      emailVerified: true,
      passwordHash: null,
      nickname,
      bio: null,
      avatarUrl: googlePicture(profile.picture),
    });

    await this.accounts.linkIdentity(
      created.id,
      profile.provider,
      profile.subject,
    );

    return this.accounts.findById(created.id);
  }
}

function verifiedEmail(profile: OidcProfile): string | null {
  if (!profile.email || !profile.emailVerified) {
    return null;
  }

  try {
    return parseEmail(profile.email);
  } catch (error: unknown) {
    if (error instanceof AccountFieldError) {
      return null;
    }

    throw error;
  }
}
