import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Server as NetServer } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import type { Duplex } from 'node:stream';
import type { Plugin } from 'vite';

const httpsPort = 5174;

export function lanHttps(rootDir: string): Plugin {
  return {
    name: 'lan-https',
    configureServer(server) {
      const ip = lanAddress();
      const httpServer = server.httpServer;
      if (!ip || !httpServer) {
        return;
      }

      let key: Buffer;
      let cert: Buffer;
      try {
        ({ key, cert } = certificate(rootDir, ip));
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : 'certificate failed';
        server.config.logger.error(`LAN HTTPS certificate was not created: ${message}`);
        return;
      }

      const secure = https.createServer({ key, cert });
      secure.on('request', (request, response) => {
        forward(request, response, listenPort(httpServer));
      });
      secure.on('upgrade', (request, socket, head) => {
        forwardUpgrade(request, socket, head, listenPort(httpServer));
      });
      secure.on('error', (error: NodeJS.ErrnoException) => {
        server.config.logger.error(`LAN HTTPS failed: ${error.message}`);
      });

      const start = () => {
        if (secure.listening) {
          return;
        }
        secure.listen(httpsPort, () => {
          server.config.logger.info(
            `Tablet Google sign-in: https://${ip}.sslip.io:${httpsPort}`,
          );
        });
      };

      if (httpServer.listening) {
        start();
      } else {
        httpServer.on('listening', start);
      }
      httpServer.on('close', () => {
        secure.close(() => undefined);
      });
    },
  };
}

function forward(request: IncomingMessage, response: ServerResponse, port: number | undefined) {
  if (!port) {
    response.writeHead(502).end();
    return;
  }

  const proxy = http.request(
    {
      hostname: '127.0.0.1',
      port,
      path: request.url,
      method: request.method,
      headers: { ...request.headers, 'x-forwarded-proto': 'https' },
    },
    (upstream) => {
      const headers = { ...upstream.headers };
      delete headers['transfer-encoding'];
      response.writeHead(upstream.statusCode ?? 502, headers);
      upstream.pipe(response);
    },
  );
  proxy.on('error', () => {
    if (response.writableEnded) {
      return;
    }
    if (!response.headersSent) {
      response.writeHead(502);
    }
    response.end();
  });
  request.pipe(proxy);
}

function forwardUpgrade(
  request: IncomingMessage,
  socket: Duplex,
  head: Buffer,
  port: number | undefined,
) {
  if (!port) {
    socket.destroy();
    return;
  }

  const proxy = http.request({
    hostname: '127.0.0.1',
    port,
    path: request.url,
    method: request.method,
    headers: { ...request.headers, 'x-forwarded-proto': 'https' },
  });
  proxy.on('upgrade', (upstream, upstreamSocket, upstreamHead) => {
    const lines = [`HTTP/1.1 ${upstream.statusCode ?? 101} ${upstream.statusMessage ?? 'Switching Protocols'}`];
    for (const [name, value] of Object.entries(upstream.headers)) {
      if (value === undefined) {
        continue;
      }
      const items = Array.isArray(value) ? value : [value];
      for (const item of items) {
        lines.push(`${name}: ${item}`);
      }
    }
    socket.write(`${lines.join('\r\n')}\r\n\r\n`);
    if (upstreamHead.length > 0) {
      socket.write(upstreamHead);
    }
    if (head.length > 0) {
      upstreamSocket.write(head);
    }
    upstreamSocket.pipe(socket);
    socket.pipe(upstreamSocket);
  });
  proxy.on('error', () => {
    socket.destroy();
  });
  proxy.end();
}

function listenPort(server: NetServer): number | undefined {
  const address = server.address();
  return typeof address === 'object' && address ? address.port : undefined;
}

function lanAddress(): string | undefined {
  const addresses: string[] = [];
  for (const entries of Object.values(os.networkInterfaces())) {
    for (const entry of entries ?? []) {
      const family = entry.family as string | number;
      if ((family !== 'IPv4' && family !== 4) || entry.internal) {
        continue;
      }
      addresses.push(entry.address);
    }
  }

  return addresses.find((address) => address.startsWith('192.168.')) ?? addresses[0];
}

function certificate(rootDir: string, ip: string): { key: Buffer; cert: Buffer } {
  const folder = path.join(rootDir, '.certs');
  const keyPath = path.join(folder, 'key.pem');
  const certPath = path.join(folder, 'cert.pem');
  const stampPath = path.join(folder, 'ip');
  if (
    fs.existsSync(stampPath) &&
    fs.readFileSync(stampPath, 'utf8') === ip &&
    fs.existsSync(keyPath) &&
    fs.existsSync(certPath)
  ) {
    return { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) };
  }

  fs.mkdirSync(folder, { recursive: true });
  const host = `${ip}.sslip.io`;
  execFileSync(
    opensslBin(),
    [
      'req',
      '-x509',
      '-newkey',
      'rsa:2048',
      '-sha256',
      '-days',
      '825',
      '-nodes',
      '-keyout',
      keyPath,
      '-out',
      certPath,
      '-subj',
      `/CN=${host}`,
      '-addext',
      `subjectAltName=DNS:${host},DNS:localhost,IP:${ip},IP:127.0.0.1`,
    ],
    { stdio: 'ignore' },
  );
  fs.writeFileSync(stampPath, ip);

  return { key: fs.readFileSync(keyPath), cert: fs.readFileSync(certPath) };
}

function opensslBin(): string {
  const homebrew = '/opt/homebrew/bin/openssl';
  if (fs.existsSync(homebrew)) {
    return homebrew;
  }

  return 'openssl';
}
