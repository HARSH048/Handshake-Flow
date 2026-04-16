import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Handshake } from './schemas/handshake.schema';
import { HandshakeInput } from './dto/handshake.input';
import { HandshakeResponse } from './dto/handshake.response';

@Injectable()
export class HandshakeService {
  constructor(
    @InjectModel(Handshake.name) private readonly model: Model<Handshake>,
  ) {}

  async process(input: HandshakeInput): Promise<HandshakeResponse> {
    const { candidateId, name, email, acknowledge } = input;

    const existing = await this.model.findOne({ candidateId });
    if (existing) {
      return {
        success: true,
        message: 'Candidate has already completed the handshake',
        candidateId,
        persisted: false,
      };
    }
    if (!acknowledge) {
      return {
        success: true,
        message: 'Handshake received but not acknowledged; no record saved',
        candidateId,
        persisted: false,
      };
    }

    try {
      await this.model.create({ candidateId, name, email, acknowledgedAt: new Date() });
    } catch (err: unknown) {
      if (typeof err === 'object' && err !== null && (err as { code?: number }).code === 11000) {
        return {
          success: true,
          message: 'Candidate has already completed the handshake',
          candidateId,
          persisted: false,
        };
      }
      throw err;
    }

    return {
      success: true,
      message: 'Handshake acknowledged and recorded successfully',
      candidateId,
      persisted: true,
    };
  }
}
