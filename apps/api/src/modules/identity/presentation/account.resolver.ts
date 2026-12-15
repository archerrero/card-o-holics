import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { ConfigService } from '@nestjs/config';
import {
  Authenticate,
  CurrentUser,
  Public,
} from '@nestjs/authentication';
import { AccountProfileService } from '../application/account-profile.service.js';
import { isGoogleConfigured } from '../application/auth.options.js';
import {
  type AccountUser,
  type AccountView,
  AccountsRepository,
} from '../application/accounts.repository.js';
import {
  Account,
  AuthOptions,
  UpdateAccountInput,
} from './account.model.js';

@Resolver(() => Account)
export class AccountResolver {
  constructor(
    private readonly accounts: AccountsRepository,
    private readonly profiles: AccountProfileService,
    private readonly config: ConfigService,
  ) {}

  @Public()
  @Query(() => AuthOptions)
  authOptions(): AuthOptions {
    return { google: isGoogleConfigured(this.config) };
  }

  @Authenticate({ optional: true })
  @Query(() => Account, { nullable: true })
  async me(@CurrentUser() user: AccountUser | null): Promise<Account | null> {
    if (!user) {
      return null;
    }

    const account = await this.accounts.findById(user.id);

    return account ? toAccount(account) : null;
  }

  @Mutation(() => Account)
  async updateAccount(
    @CurrentUser() user: AccountUser,
    @Args('input') input: UpdateAccountInput,
  ): Promise<Account> {
    const account = await this.profiles.update(user.id, input);

    return toAccount(account);
  }
}

function toAccount(account: AccountView): Account {
  return {
    id: account.id,
    email: account.email,
    emailVerified: account.emailVerified,
    nickname: account.nickname,
    bio: account.bio,
    avatarUrl: account.avatarUrl,
    hasPassword: account.hasPassword,
    googleConnected: account.googleConnected,
    admin: account.admin,
    createdAt: account.createdAt.toISOString(),
  };
}
