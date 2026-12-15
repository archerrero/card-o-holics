import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { WsAdapter } from '@nestjs/platform-ws';
import { AppModule } from './app.module.js';
import { webOrigin } from './modules/identity/application/auth.options.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  app.useWebSocketAdapter(new WsAdapter(app));
  app.useBodyParser('json', { limit: '300kb' });
  app.enableShutdownHooks();
  app.enableCors();
  const config = app.get(ConfigService);
  app.enableCsrfProtection({ trustedOrigins: [webOrigin(config)] });
  const port = Number(config.get<string>('PORT') ?? '3000');
  await app.listen(port);
}

try {
  await bootstrap();
} catch (error: unknown) {
  console.error(error);
  process.exit(1);
}
