import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { join } from 'path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.GRPC,
    options: {
      package: 'handshake',
      protoPath: join(__dirname, '../proto/handshake.proto'),
      url: `0.0.0.0:${process.env.GRPC_PORT ?? 50051}`,
      loader: { keepCase: true },
    },
  });

  await app.startAllMicroservices();
  await app.listen(process.env.PORT ?? 4000);

  console.log(`GraphQL: http://localhost:${process.env.PORT ?? 4000}/graphql`);
  console.log(`gRPC:    port ${process.env.GRPC_PORT ?? 50051}`);
}

bootstrap();
