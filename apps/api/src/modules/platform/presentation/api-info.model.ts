import { Field, ObjectType } from '@nestjs/graphql';

@ObjectType()
export class ApiInfo {
  @Field()
  name: string;

  @Field()
  version: string;

  @Field(() => [String])
  modules: string[];
}
