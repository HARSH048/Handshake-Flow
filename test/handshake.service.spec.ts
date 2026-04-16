import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { HandshakeService } from '../src/handshake/handshake.service';
import { Handshake } from '../src/handshake/schemas/handshake.schema';

const mockModel = {
  findOne: jest.fn(),
  create: jest.fn(),
};

describe('HandshakeService', () => {
  let service: HandshakeService;

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HandshakeService,
        { provide: getModelToken(Handshake.name), useValue: mockModel },
      ],
    }).compile();

    service = module.get<HandshakeService>(HandshakeService);
  });

  it('returns persisted: false when candidate already exists', async () => {
    mockModel.findOne.mockResolvedValue({ candidateId: 'c1' });

    const result = await service.process({
      candidateId: 'c1',
      name: 'John',
      email: 'john@test.com',
      acknowledge: true,
    });

    expect(result.success).toBe(true);
    expect(result.persisted).toBe(false);
    expect(result.message).toMatch(/already completed/i);
    expect(mockModel.create).not.toHaveBeenCalled();
  });

  it('returns persisted: false when acknowledge is false', async () => {
    mockModel.findOne.mockResolvedValue(null);

    const result = await service.process({
      candidateId: 'c2',
      name: 'Jane',
      email: 'jane@test.com',
      acknowledge: false,
    });

    expect(result.success).toBe(true);
    expect(result.persisted).toBe(false);
    expect(mockModel.create).not.toHaveBeenCalled();
  });

  it('persists when new candidate acknowledges', async () => {
    mockModel.findOne.mockResolvedValue(null);
    mockModel.create.mockResolvedValue({ candidateId: 'c3' });

    const result = await service.process({
      candidateId: 'c3',
      name: 'Bob',
      email: 'bob@test.com',
      acknowledge: true,
    });

    expect(result.success).toBe(true);
    expect(result.persisted).toBe(true);
    expect(mockModel.create).toHaveBeenCalledWith({
      candidateId: 'c3',
      name: 'Bob',
      email: 'bob@test.com',
      acknowledgedAt: expect.any(Date),
    });
  });

  it('returns persisted: false on concurrent duplicate insert (E11000)', async () => {
    mockModel.findOne.mockResolvedValue(null);
    const dupError = Object.assign(new Error('E11000 duplicate key'), { code: 11000 });
    mockModel.create.mockRejectedValue(dupError);

    const result = await service.process({
      candidateId: 'c4',
      name: 'Eve',
      email: 'eve@test.com',
      acknowledge: true,
    });

    expect(result.success).toBe(true);
    expect(result.persisted).toBe(false);
    expect(result.message).toMatch(/already completed/i);
  });

  it('propagates unexpected DB errors', async () => {
    mockModel.findOne.mockRejectedValue(new Error('DB down'));

    await expect(
      service.process({
        candidateId: 'c5',
        name: 'Carol',
        email: 'carol@test.com',
        acknowledge: true,
      }),
    ).rejects.toThrow('DB down');
  });
});
