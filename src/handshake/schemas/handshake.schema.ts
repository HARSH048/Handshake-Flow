import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';

@Schema({ timestamps: true })
export class Handshake extends Document {
  @Prop({ required: true })
  candidateId!: string;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true })
  email!: string;

  @Prop()
  acknowledgedAt!: Date;
}

export const HandshakeSchema = SchemaFactory.createForClass(Handshake);

HandshakeSchema.index({ candidateId: 1 }, { unique: true });
