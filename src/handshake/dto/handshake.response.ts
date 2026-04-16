import { ObjectType, Field } from '@nestjs/graphql';

@ObjectType()
export class HandshakeResponse {
  @Field()
  success!: boolean;

  @Field()
  message!: string;

  @Field()
  candidateId!: string;

  @Field()
  persisted!: boolean;
}
