import path from 'node:path';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { lanHttps } from './lan-https.ts';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function apiProxy(websocket = false) {
  return {
    target: 'http://localhost:3000',
    changeOrigin: false,
    ...(websocket ? { ws: true } : {}),
  };
}

export default defineConfig({
  plugins: [react(), lanHttps(rootDir)],
  resolve: {
    tsconfigPaths: true,
    alias: {
      '@app': path.resolve(rootDir, 'src/app'),
      '@pages': path.resolve(rootDir, 'src/pages'),
      '@widgets': path.resolve(rootDir, 'src/widgets'),
      '@features': path.resolve(rootDir, 'src/features'),
      '@entities': path.resolve(rootDir, 'src/entities'),
      '@shared': path.resolve(rootDir, 'src/shared'),
    },
  },
  server: {
    host: true,
    allowedHosts: ['.sslip.io', '.nip.io'],
    proxy: {
      '/graphql': apiProxy(),
      '/auth': apiProxy(),
      '/bluff': apiProxy(true),
      '/books': apiProxy(true),
      '/hearts': apiProxy(true),
      '/spades': apiProxy(true),
      '/president': apiProxy(true),
    },
  },
});
