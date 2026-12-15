import type { IncomingMessage } from 'node:http';
import { Injectable } from '@nestjs/common';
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
import { HeartsService } from '../application/hearts.service.js';
import { openSeat, SeatHub, send } from './seat-hub.js';

@WebSocketGateway({ path: '/hearts' })
@Injectable()
export class HeartsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly hub = new SeatHub();

  constructor(
    private readonly wsAuth: WsAuthenticator,
    private readonly hearts: HeartsService,
  ) {}

  async handleConnection(
    client: WebSocket,
    request: IncomingMessage,
  ): Promise<void> {
    const session = await openSeat(
      this.wsAuth,
      client,
      request,
      (code, userId) => this.hearts.view(code, userId) !== null,
    );

    if (!session) {
      return;
    }

    this.hub.join(client, session);
    const view = this.hearts.view(session.code, session.userId);

    if (view) {
      send(client, 'state', view);
    }
  }

  handleDisconnect(client: WebSocket): void {
    this.hub.leave(client);
  }

  @SubscribeMessage('pass')
  onPass(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    this.move(client, (code, userId) => {
      const cardIds = parseCardIds(body);

      if (!cardIds) {
        send(client, 'error', { message: 'Choose 3 cards to pass.' });
        return null;
      }

      return this.hearts.pass(code, userId, cardIds);
    });
  }

  @SubscribeMessage('play')
  onPlay(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    this.move(client, (code, userId) => {
      const cardId = parseCardId(body);

      if (!cardId) {
        send(client, 'error', { message: 'Choose a card to play.' });
        return null;
      }

      return this.hearts.play(code, userId, cardId);
    });
  }

  private move(
    client: WebSocket,
    act: (
      code: string,
      userId: string,
    ) => { ok: boolean; message?: string } | null,
  ): void {
    const session = this.hub.session(client);

    if (!session) {
      return;
    }

    const result = act(session.code, session.userId);

    if (!result) {
      return;
    }

    if (!result.ok) {
      send(client, 'error', { message: result.message });
      return;
    }

    this.hub.publish(session.code, (userId) => this.hearts.view(session.code, userId));
  }
}

function parseCardId(body: unknown): string | null {
  if (typeof body !== 'object' || body === null || !('cardId' in body)) {
    return null;
  }

  return typeof body.cardId === 'string' && body.cardId.length > 0
    ? body.cardId
    : null;
}

function parseCardIds(body: unknown): string[] | null {
  if (typeof body !== 'object' || body === null || !('cardIds' in body)) {
    return null;
  }

  if (!Array.isArray(body.cardIds) || !body.cardIds.every((id) => typeof id === 'string')) {
    return null;
  }

  return body.cardIds;
}
