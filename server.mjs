// Hostinger starts this file. Root directory `/`, entry `server.mjs`, build script `build`.
if (!process.env.NODE_ENV) {
  process.env.NODE_ENV = 'production';
}

await import('./apps/api/dist/main.js');
