import { Injectable } from '@nestjs/common';
import {
  AuthenticationRegistry,
  SessionCookieProvider,
  type SessionRecord,
} from '@nestjs/authentication';
import {
  AccountsRepository,
  type AccountUser,
} from './accounts.repository.js';

@Injectable()
export class SessionAuth extends SessionCookieProvider<AccountUser> {
  constructor(
    private readonly accounts: AccountsRepository,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  validate(session: SessionRecord): Promise<AccountUser | null> {
    return this.accounts.findUserById(session.userId);
  }
}
