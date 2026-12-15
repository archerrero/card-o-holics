import { Field, ID, InputType, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class Account {
  @Field(() => ID)
  id: string;

  @Field()
  email: string;

  @Field()
  emailVerified: boolean;

  @Field()
  nickname: string;

  @Field(() => String, { nullable: true })
  bio: string | null;

  @Field(() => String, { nullable: true })
  avatarUrl: string | null;

  @Field()
  hasPassword: boolean;

  @Field()
  googleConnected: boolean;

  @Field()
  admin: boolean;

  @Field()
  createdAt: string;
}

@ObjectType()
export class AuthOptions {
  @Field()
  google: boolean;
}

@InputType()
export class UpdateAccountInput {
  @Field()
  nickname: string;

  @Field(() => String, { nullable: true })
  bio?: string | null;

  @Field(() => String, { nullable: true })
  avatarUrl?: string | null;
}
