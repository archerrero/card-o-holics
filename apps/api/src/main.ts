import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { WsAdapter } from '@nestjs/platform-ws';
import { AppModule } from './app.module.js';
import { attachWebApp, defaultWebDist } from './infrastructure/http/web-app.js';
import { applyMigrations } from './migrate.js';
import { webOrigin } from './modules/identity/application/auth.options.js';

async function bootstrap(): Promise<void> {
  if (process.env.NODE_ENV === 'production') {
    const databaseUrl = process.env.DATABASE_URL?.trim() ?? '';
    if (databaseUrl.length === 0) {
      throw new Error('DATABASE_URL is required');
    }
    await applyMigrations(databaseUrl, import.meta.url);
  }

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bodyParser: false,
  });
  if (process.env.NODE_ENV === 'production') {
    app.getHttpAdapter().getInstance().set('trust proxy', 1);
  }
  app.useWebSocketAdapter(new WsAdapter(app));
  app.useBodyParser('json', { limit: '300kb' });
  app.enableShutdownHooks();
  app.enableCors();
  const config = app.get(ConfigService);
  app.enableCsrfProtection({ trustedOrigins: [webOrigin(config)] });
  const webDist = defaultWebDist();
  if (process.env.NODE_ENV === 'production' && !attachWebApp(app, webDist)) {
    console.error(`Web build not found at ${webDist}`);
  }
  const port = Number(config.get<string>('PORT') ?? '3000');
  await app.listen(port, '0.0.0.0');
}

try {
  await bootstrap();
} catch (error: unknown) {
  console.error(error);
  process.exit(1);
}
