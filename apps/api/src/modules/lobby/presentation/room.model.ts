import { Field, ID, Int, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class RoomPlayer {
  @Field(() => ID)
  userId: string;

  @Field(() => Boolean)
  bot?: boolean;

  @Field()
  nickname: string;

  @Field(() => Int)
  seat: number;

  @Field(() => Boolean)
  online?: boolean;
}

@ObjectType()
export class Room {
  @Field(() => ID)
  id: string;

  @Field(() => Int)
  cardsEach: number;

  @Field()
  code: string;

  @Field()
  name: string;

  @Field()
  gameId: string;

  @Field(() => ID)
  hostId: string;

  @Field()
  status: string;

  @Field(() => ID, { nullable: true })
  leaderId: string | null;

  @Field(() => ID, { nullable: true })
  lastWinnerId: string | null;

  @Field(() => Int)
  seatCount: number;

  @Field(() => Boolean)
  listed: boolean;

  @Field(() => Boolean)
  saved: boolean;

  @Field(() => [RoomPlayer])
  players: RoomPlayer[];
}
