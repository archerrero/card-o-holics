import { Parent, ResolveField, Resolver } from '@nestjs/graphql';
import {
  EventBus,
  presenceOfEvent,
  type PresenceOfPayload,
} from '../../../infrastructure/events/index.js';
import { RoomPlayer } from './room.model.js';

@Resolver(() => RoomPlayer)
export class RoomPlayerResolver {
  constructor(private readonly events: EventBus) {}

  @ResolveField(() => Boolean)
  bot(@Parent() player: { botUrl?: string | null }): boolean {
    return Boolean(player.botUrl);
  }

  @ResolveField(() => Boolean)
  online(@Parent() player: { userId: string; botUrl?: string | null }): boolean {
    if (player.botUrl) {
      return true;
    }

    const payload: PresenceOfPayload = {
      userIds: [player.userId],
      onlineIds: [],
    };
    this.events.publish(presenceOfEvent(payload));

    return payload.onlineIds.includes(player.userId);
  }
}
