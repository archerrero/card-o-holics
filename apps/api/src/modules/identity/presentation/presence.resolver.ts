import {
  Args,
  Int,
  Mutation,
  Parent,
  ResolveField,
  Resolver,
} from '@nestjs/graphql';
import { CurrentUser } from '@nestjs/authentication';
import { PresenceService } from '../application/presence.service.js';
import type { AccountUser } from '../application/accounts.repository.js';
import { FriendPerson } from './friends.model.js';

@Resolver(() => FriendPerson)
export class PresenceResolver {
  constructor(private readonly presence: PresenceService) {}

  @Mutation(() => Int)
  heartbeat(
    @CurrentUser() user: AccountUser,
    @Args('online', { type: () => Boolean }) online: boolean,
    @Args('generation', { type: () => Int, nullable: true })
    generation?: number | null,
  ): number {
    if (online) {
      return this.presence.touch(user.id);
    }

    if (typeof generation === 'number') {
      this.presence.leave(user.id, generation);
    }

    return 0;
  }

  @ResolveField(() => Boolean)
  online(@Parent() person: { id: string }): boolean {
    return this.presence.isOnline(person.id);
  }
}
