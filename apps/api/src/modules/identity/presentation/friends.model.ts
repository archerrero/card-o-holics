import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class FriendPerson {
  @Field(() => ID)
  id: string;

  @Field()
  nickname: string;

  @Field(() => Boolean)
  online?: boolean;
}

@ObjectType()
export class FriendRequest {
  @Field(() => FriendPerson)
  person: FriendPerson;

  @Field()
  createdAt: string;
}

@ObjectType()
export class RecentPlayer {
  @Field(() => FriendPerson)
  person: FriendPerson;

  @Field()
  playedAt: string;
}

@ObjectType()
export class FriendsBoard {
  @Field(() => [FriendPerson])
  friends: FriendPerson[];

  @Field(() => [FriendRequest])
  incoming: FriendRequest[];

  @Field(() => [FriendPerson])
  outgoing: FriendPerson[];

  @Field(() => [RecentPlayer])
  recent: RecentPlayer[];
}

@ObjectType()
export class Notice {
  @Field(() => ID)
  id: string;

  @Field()
  kind: string;

  @Field()
  body: string;

  @Field()
  createdAt: string;
}
