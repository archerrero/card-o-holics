import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';

const API_ROOTS = [
  '/graphql',
  '/auth',
  '/health',
  '/bluff',
  '/books',
  '/hearts',
  '/spades',
  '/president',
];

export function isSpaRequest(method: string, path: string): boolean {
  const verb = method.toUpperCase();
  if (verb !== 'GET' && verb !== 'HEAD') {
    return false;
  }

  const pathname = path.split('?')[0] ?? '/';
  if (
    API_ROOTS.some(
      (root) => pathname === root || pathname.startsWith(`${root}/`),
    )
  ) {
    return false;
  }

  const leaf = pathname.slice(pathname.lastIndexOf('/') + 1);

  return !leaf.includes('.');
}

export function webDistFrom(
  moduleUrl: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  const configured = env.WEB_DIST?.trim();
  if (configured) {
    return resolve(configured);
  }

  return resolve(dirname(fileURLToPath(moduleUrl)), '../../../../web/dist');
}

export function defaultWebDist(env: NodeJS.ProcessEnv = process.env): string {
  return webDistFrom(import.meta.url, env);
}

export function attachWebApp(
  app: NestExpressApplication,
  webDist: string,
): boolean {
  if (!existsSync(webDist)) {
    return false;
  }

  app.useStaticAssets(webDist, { index: false, fallthrough: true });
  app.use((request: Request, response: Response, next: NextFunction) => {
    if (!isSpaRequest(request.method, request.path)) {
      next();
      return;
    }

    response.sendFile(resolve(webDist, 'index.html'), (error?: Error) => {
      if (error) {
        next(error);
      }
    });
  });

  return true;
}
