import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  AccountsRepository,
  type AccountUser,
} from './accounts.repository.js';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  adminIsLocked,
  type ManagedUser,
} from './admins.js';

export class AdminsError extends Error {
  constructor(
    message: string,
    readonly forbidden = false,
  ) {
    super(message);
    this.name = 'AdminsError';
  }
}

@Injectable()
export class AdminsService implements OnModuleInit {
  constructor(private readonly accounts: AccountsRepository) {}

  onModuleInit(): Promise<void> {
    return this.accounts.grantAdminByEmail(BOOTSTRAP_ADMIN_EMAIL);
  }

  async list(actor: AccountUser): Promise<ManagedUser[]> {
    if (!actor.admin) {
      throw new AdminsError('Only an admin can view admins.', true);
    }

    return this.accounts.listAdmins();
  }

  async set(
    actor: AccountUser,
    name: string,
    admin: boolean,
  ): Promise<ManagedUser[]> {
    if (!actor.admin) {
      throw new AdminsError('Only an admin can change admins.', true);
    }

    const trimmed = name.normalize('NFC').trim().replace(/\s+/g, ' ');

    if (trimmed.length === 0) {
      throw new AdminsError('Enter a nickname or email.');
    }

    const player = trimmed.includes('@')
      ? await this.accounts.findManagedByEmail(trimmed.toLowerCase())
      : await this.accounts.findManagedByNickname(trimmed);

    if (!player) {
      throw new AdminsError('No player uses that nickname or email.');
    }

    if (!admin && adminIsLocked(actor.id, player)) {
      throw new AdminsError(
        player.id === actor.id
          ? 'You can’t remove your own admin access.'
          : 'That admin always stays an admin.',
      );
    }

    if (player.admin !== admin) {
      await this.accounts.setAdmin(player.id, admin);
    }

    return this.accounts.listAdmins();
  }
}
