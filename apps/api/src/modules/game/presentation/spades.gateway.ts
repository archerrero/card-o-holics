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
import { SpadesService } from '../application/spades.service.js';
import { openSeat, SeatHub, send } from './seat-hub.js';

@WebSocketGateway({ path: '/spades' })
@Injectable()
export class SpadesGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly hub = new SeatHub();

  constructor(
    private readonly wsAuth: WsAuthenticator,
    private readonly spades: SpadesService,
  ) {}

  async handleConnection(
    client: WebSocket,
    request: IncomingMessage,
  ): Promise<void> {
    const session = await openSeat(
      this.wsAuth,
      client,
      request,
      (code, userId) => this.spades.view(code, userId) !== null,
    );

    if (!session) {
      return;
    }

    this.hub.join(client, session);
    const view = this.spades.view(session.code, session.userId);

    if (view) {
      send(client, 'state', view);
    }
  }

  handleDisconnect(client: WebSocket): void {
    this.hub.leave(client);
  }

  @SubscribeMessage('bid')
  onBid(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    this.move(client, (code, userId) => {
      const amount = parseBid(body);

      if (amount === null) {
        send(client, 'error', { message: 'Bid nil or a number from 1 to 13.' });
        return null;
      }

      return this.spades.bid(code, userId, amount);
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

      return this.spades.play(code, userId, cardId);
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

    this.hub.publish(session.code, (userId) => this.spades.view(session.code, userId));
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

function parseBid(body: unknown): number | null {
  if (typeof body !== 'object' || body === null || !('bid' in body)) {
    return null;
  }

  return typeof body.bid === 'number' && Number.isInteger(body.bid) ? body.bid : null;
}
