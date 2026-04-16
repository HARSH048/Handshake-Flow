import { Controller } from '@nestjs/common';
import { GrpcMethod, RpcException } from '@nestjs/microservices';
import { HandshakeService } from './handshake.service';
import { HandshakeInput } from './dto/handshake.input';

interface HandshakeGrpcRequest {
  candidate_id: string;
  name: string;
  email: string;
  acknowledge: boolean;
}

@Controller()
export class HandshakeGrpcController {
  constructor(private readonly handshakeService: HandshakeService) {}

  @GrpcMethod('HandshakeService', 'TakeHomeHandshake')
  async takeHomeHandshake(data: HandshakeGrpcRequest) {
    const input: HandshakeInput = {
      candidateId: data.candidate_id,
      name: data.name,
      email: data.email,
      acknowledge: data.acknowledge,
    };

    try {
      const result = await this.handshakeService.process(input);
      return {
        success: result.success,
        message: result.message,
        candidate_id: result.candidateId,
        persisted: result.persisted,
      };
    } catch (err: unknown) {
      throw new RpcException(err instanceof Error ? err.message : 'Internal error');
    }
  }
}
