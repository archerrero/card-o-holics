import { Field, ID, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ManagedPlayer {
  @Field(() => ID)
  id: string;

  @Field()
  nickname: string;

  @Field()
  email: string;

  @Field()
  locked: boolean;
}
