import type { IncomingMessage } from 'node:http';
import { Injectable, type OnModuleInit } from '@nestjs/common';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';
import { WsAuthenticator } from '@nestjs/authentication';
import { WebSocket } from 'ws';
import {
  BLUFF_UPDATED,
  EventBus,
  type BluffUpdatedPayload,
} from '../../../infrastructure/events/index.js';
import { MatchesService } from '../application/matches.service.js';

type SeatSession = {
  userId: string;
  code: string;
};

@WebSocketGateway({ path: '/bluff' })
@Injectable()
export class BluffGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  private readonly sessions = new WeakMap<WebSocket, SeatSession>();
  private readonly sockets = new Map<string, Set<WebSocket>>();

  constructor(
    private readonly wsAuth: WsAuthenticator,
    private readonly matches: MatchesService,
    private readonly events: EventBus,
  ) {}

  onModuleInit(): void {
    this.events.subscribe<BluffUpdatedPayload>(BLUFF_UPDATED, (event) => {
      this.push(event.payload.code);
    });
  }

  async handleConnection(
    client: WebSocket,
    request: IncomingMessage,
  ): Promise<void> {
    const result = await this.wsAuth.authenticateConnection(client, request);
    const player = playerOf(result?.user);

    if (!player) {
      return;
    }

    const code = codeFrom(request);
    const view = this.matches.view(code, player.id);

    if (!view) {
      send(client, 'error', {
        message: 'You’re seated for the next hand. This one has already started.',
      });
      client.close(1008, 'Not seated');
      return;
    }

    this.sessions.set(client, { userId: player.id, code });
    const group = this.sockets.get(code) ?? new Set<WebSocket>();
    group.add(client);
    this.sockets.set(code, group);
    send(client, 'state', view);
  }

  handleDisconnect(client: WebSocket): void {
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

  @SubscribeMessage('play')
  onPlay(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    const session = this.sessions.get(client);

    if (!session) {
      return;
    }

    const move = parsePlay(body);

    if (!move) {
      send(client, 'error', { message: 'Choose 1 to 5 cards and a rank.' });
      return;
    }

    const result = this.matches.play(
      session.code,
      session.userId,
      move.cardIds,
      move.rank,
    );

    if (!result.ok) {
      send(client, 'error', { message: result.message });
      return;
    }

    this.push(session.code);
  }

  @SubscribeMessage('bluff')
  onBluff(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    const session = this.sessions.get(client);

    if (!session) {
      return;
    }

    const cardId = parseCardId(body);

    if (!cardId) {
      send(client, 'error', { message: 'Choose a card to turn over.' });
      return;
    }

    const result = this.matches.bluff(session.code, session.userId, cardId);

    if (!result.ok) {
      send(client, 'error', { message: result.message });
      return;
    }

    this.push(session.code);
  }

  private push(code: string): void {
    const group = this.sockets.get(code);

    if (!group) {
      return;
    }

    for (const client of group) {
      const session = this.sessions.get(client);

      if (!session || client.readyState !== WebSocket.OPEN) {
        continue;
      }

      const view = this.matches.view(code, session.userId);

      if (view) {
        send(client, 'state', view);
      }
    }
  }
}

function send(client: WebSocket, event: string, data: unknown): void {
  if (client.readyState !== WebSocket.OPEN) {
    return;
  }

  client.send(JSON.stringify({ event, data }));
}

function codeFrom(request: IncomingMessage): string {
  const url = new URL(request.url ?? '', 'http://localhost');

  return url.searchParams.get('code')?.trim().toUpperCase() ?? '';
}

function playerOf(user: unknown): { id: string; nickname: string } | null {
  if (typeof user !== 'object' || user === null || !('id' in user)) {
    return null;
  }

  if (typeof user.id !== 'string' || user.id.length === 0) {
    return null;
  }

  const nickname =
    'nickname' in user && typeof user.nickname === 'string'
      ? user.nickname
      : 'Player';

  return { id: user.id, nickname };
}

function parseCardId(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('cardId' in body)) {
    return null;
  }

  return typeof body.cardId === 'string' && body.cardId.length > 0
    ? body.cardId
    : null;
}

function parsePlay(
  body: unknown,
): { cardIds: string[]; rank: string } | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  if (!('cardIds' in body) || !Array.isArray(body.cardIds)) {
    return null;
  }

  if (!body.cardIds.every((id) => typeof id === 'string')) {
    return null;
  }

  if (!('rank' in body) || typeof body.rank !== 'string') {
    return null;
  }

  return { cardIds: body.cardIds, rank: body.rank };
}
