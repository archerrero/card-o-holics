import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class BotPlayer {
  @Field(() => ID)
  id: string;

  @Field()
  nickname: string;

  @Field()
  url: string;
}
