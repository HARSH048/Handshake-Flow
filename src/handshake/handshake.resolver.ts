import { Resolver, Mutation, Args, Query } from '@nestjs/graphql';
import { Inject, OnModuleInit } from '@nestjs/common';
import { ClientGrpc } from '@nestjs/microservices';
import { Observable, lastValueFrom } from 'rxjs';
import { GraphQLError } from 'graphql';
import { HandshakeResponse } from './dto/handshake.response';

interface HandshakeGrpcService {
  takeHomeHandshake(data: {
    candidate_id: string;
    name: string;
    email: string;
    acknowledge: boolean;
  }): Observable<{
    success: boolean;
    message: string;
    candidate_id: string;
    persisted: boolean;
  }>;
}

@Resolver(() => HandshakeResponse)
export class HandshakeResolver implements OnModuleInit {
  private grpcService!: HandshakeGrpcService;

  constructor(@Inject('HANDSHAKE_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.grpcService = this.client.getService<HandshakeGrpcService>('HandshakeService');
  }

  @Query(() => String)
  health(): string {
    return 'OK';
  }

  @Mutation(() => HandshakeResponse)
  async takeHomeHandshake(
    @Args('candidateId') candidateId: string,
    @Args('name') name: string,
    @Args('email') email: string,
    @Args('acknowledge') acknowledge: boolean,
  ): Promise<HandshakeResponse> {
    try {
      const response = await lastValueFrom(
        this.grpcService.takeHomeHandshake({
          candidate_id: candidateId,
          name,
          email,
          acknowledge,
        }),
      );

      return {
        success: response.success,
        message: response.message,
        candidateId: response.candidate_id,
        persisted: response.persisted,
      };
    } catch {
      throw new GraphQLError('Handshake service unavailable', {
        extensions: { code: 'SERVICE_UNAVAILABLE' },
      });
    }
  }
}
