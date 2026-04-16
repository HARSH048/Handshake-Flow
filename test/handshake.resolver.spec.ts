import { Test, TestingModule } from '@nestjs/testing';
import { of, throwError } from 'rxjs';
import { HandshakeResolver } from '../src/handshake/handshake.resolver';

const mockGrpcService = {
  takeHomeHandshake: jest.fn(),
};

const mockClientGrpc = {
  getService: jest.fn().mockReturnValue(mockGrpcService),
};

describe('HandshakeResolver', () => {
  let resolver: HandshakeResolver;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HandshakeResolver,
        { provide: 'HANDSHAKE_PACKAGE', useValue: mockClientGrpc },
      ],
    }).compile();

    resolver = module.get<HandshakeResolver>(HandshakeResolver);
    resolver.onModuleInit();
  });

  it('calls gRPC with snake_case args and returns mapped result', async () => {
    mockGrpcService.takeHomeHandshake.mockReturnValue(
      of({
        success: true,
        message: 'Handshake acknowledged and recorded successfully',
        candidate_id: 'c1',
        persisted: true,
      }),
    );

    const result = await resolver.takeHomeHandshake('c1', 'Alice', 'alice@test.com', true);

    expect(result.candidateId).toBe('c1');
    expect(result.persisted).toBe(true);
    expect(mockGrpcService.takeHomeHandshake).toHaveBeenCalledWith({
      candidate_id: 'c1',
      name: 'Alice',
      email: 'alice@test.com',
      acknowledge: true,
    });
  });

  it('maps candidate_id from gRPC response to candidateId', async () => {
    mockGrpcService.takeHomeHandshake.mockReturnValue(
      of({
        success: true,
        message: 'Already completed',
        candidate_id: 'c2',
        persisted: false,
      }),
    );

    const result = await resolver.takeHomeHandshake('c2', 'Bob', 'bob@test.com', true);

    expect(result.candidateId).toBe('c2');
    expect(result.persisted).toBe(false);
  });

  it('throws GraphQLError when gRPC call fails', async () => {
    mockGrpcService.takeHomeHandshake.mockReturnValue(
      throwError(() => new Error('gRPC unavailable')),
    );

    await expect(
      resolver.takeHomeHandshake('c3', 'Carol', 'carol@test.com', true),
    ).rejects.toThrow('Handshake service unavailable');
  });
});
