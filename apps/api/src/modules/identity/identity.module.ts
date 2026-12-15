import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthenticationRegistry } from '@nestjs/authentication';
import { registerContext } from '../../infrastructure/events/index.js';
import { AccountLinker } from './application/account-linker.js';
import { AccountProfileService } from './application/account-profile.service.js';
import { AccountsRepository } from './application/accounts.repository.js';
import { AdminsService } from './application/admins.service.js';
import { BotsService } from './application/bots.service.js';
import { isGoogleConfigured } from './application/auth.options.js';
import { CredentialsService } from './application/credentials.service.js';
import { SessionAuth } from './application/session-auth.provider.js';
import { DrizzleAuthenticationStore } from './infrastructure/drizzle-authentication.store.js';
import { FriendsRepository } from './application/friends.repository.js';
import { FriendsService } from './application/friends.service.js';
import { PresenceService } from './application/presence.service.js';
import { AccountResolver } from './presentation/account.resolver.js';
import { AdminsResolver } from './presentation/admins.resolver.js';
import { BotsResolver } from './presentation/bots.resolver.js';
import { FriendsResolver } from './presentation/friends.resolver.js';
import { PresenceResolver } from './presentation/presence.resolver.js';
import { AuthController } from './presentation/auth.controller.js';
import { OidcController } from './presentation/oidc.controller.js';

@Module({
  controllers: [AuthController, OidcController],
  providers: [
    registerContext('identity'),
    AccountsRepository,
    DrizzleAuthenticationStore,
    CredentialsService,
    AccountProfileService,
    AdminsService,
    BotsService,
    FriendsRepository,
    FriendsService,
    PresenceService,
    SessionAuth,
    {
      provide: AccountLinker,
      inject: [ConfigService, AccountsRepository, AuthenticationRegistry],
      useFactory: (
        config: ConfigService,
        accounts: AccountsRepository,
        registry: AuthenticationRegistry,
      ) => {
        if (!isGoogleConfigured(config)) {
          return { configured: false };
        }

        return new AccountLinker(accounts, registry);
      },
    },
    AccountResolver,
    AdminsResolver,
    BotsResolver,
    FriendsResolver,
    PresenceResolver,
  ],
})
export class IdentityModule {}
