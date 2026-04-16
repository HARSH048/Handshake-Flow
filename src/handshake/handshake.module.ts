import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { join } from 'path';
import { HandshakeResolver } from './handshake.resolver';
import { HandshakeGrpcController } from './handshake.grpc.controller';
import { HandshakeService } from './handshake.service';
import { Handshake, HandshakeSchema } from './schemas/handshake.schema';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: Handshake.name, schema: HandshakeSchema }]),
    ClientsModule.registerAsync([
      {
        name: 'HANDSHAKE_PACKAGE',
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.GRPC,
          options: {
            package: 'handshake',
            protoPath: join(__dirname, '../../proto/handshake.proto'),
            url: `localhost:${config.get<string>('GRPC_PORT', '50051')}`,
            loader: { keepCase: true },
          },
        }),
      },
    ]),
  ],
  providers: [HandshakeResolver, HandshakeService],
  controllers: [HandshakeGrpcController],
})
export class HandshakeModule {}
