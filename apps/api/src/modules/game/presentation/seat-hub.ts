import type { IncomingMessage } from 'node:http';
import type { WsAuthenticator } from '@nestjs/authentication';
import { WebSocket } from 'ws';

export type SeatSession = {
  userId: string;
  code: string;
};

export class SeatHub {
  private readonly sessions = new WeakMap<WebSocket, SeatSession>();
  private readonly sockets = new Map<string, Set<WebSocket>>();

  join(client: WebSocket, session: SeatSession): void {
    this.sessions.set(client, session);
    const group = this.sockets.get(session.code) ?? new Set<WebSocket>();
    group.add(client);
    this.sockets.set(session.code, group);
  }

  leave(client: WebSocket): void {
    const session = this.sessions.get(client);

    if (!session) {
      return;
    }

    this.sessions.delete(client);
    const group = this.sockets.get(session.code);
    group?.delete(client);

    if (group && group.size === 0) {
      this.sockets.delete(session.code);
    }
  }

  session(client: WebSocket): SeatSession | undefined {
    return this.sessions.get(client);
  }

  publish(code: string, viewFor: (userId: string) => unknown): void {
    const group = this.sockets.get(code);

    if (!group) {
      return;
    }

    for (const client of group) {
      const session = this.sessions.get(client);

      if (!session || client.readyState !== WebSocket.OPEN) {
        continue;
      }

      const view = viewFor(session.userId);

      if (view) {
        send(client, 'state', view);
      }
    }
  }
}

export async function openSeat(
  wsAuth: WsAuthenticator,
  client: WebSocket,
  request: IncomingMessage,
  seated: (code: string, userId: string) => boolean,
): Promise<SeatSession | null> {
  const result = await wsAuth.authenticateConnection(client, request);
  const player = playerOf(result?.user);

  if (!player) {
    return null;
  }

  const code = codeFrom(request);

  if (!seated(code, player.id)) {
    send(client, 'error', {
      message: 'You’re seated for the next hand. This one has already started.',
    });
    client.close(1008, 'Not seated');
    return null;
  }

  return { userId: player.id, code };
}

export function send(client: WebSocket, event: string, data: unknown): void {
  if (client.readyState !== WebSocket.OPEN) {
    return;
  }

  client.send(JSON.stringify({ event, data }));
}

export function codeFrom(request: IncomingMessage): string {
  const url = new URL(request.url ?? '', 'http://localhost');

  return url.searchParams.get('code')?.trim().toUpperCase() ?? '';
}

function playerOf(user: unknown): { id: string } | null {
  if (typeof user !== 'object' || user === null || !('id' in user)) {
    return null;
  }

  if (typeof user.id !== 'string' || user.id.length === 0) {
    return null;
  }

  return { id: user.id };
}
