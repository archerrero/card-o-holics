import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.enableCors();
  const config = app.get(ConfigService);
  const port = Number(config.get<string>('PORT') ?? '3000');
  await app.listen(port);
}

try {
  await bootstrap();
} catch (error: unknown) {
  console.error(error);
  process.exit(1);
}
