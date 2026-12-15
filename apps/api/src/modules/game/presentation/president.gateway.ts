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
import { PresidentService } from '../application/president.service.js';
import { openSeat, SeatHub, send } from './seat-hub.js';

@WebSocketGateway({ path: '/president' })
@Injectable()
export class PresidentGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly hub = new SeatHub();

  constructor(
    private readonly wsAuth: WsAuthenticator,
    private readonly president: PresidentService,
  ) {}

  async handleConnection(
    client: WebSocket,
    request: IncomingMessage,
  ): Promise<void> {
    const session = await openSeat(
      this.wsAuth,
      client,
      request,
      (code, userId) => this.president.view(code, userId) !== null,
    );

    if (!session) {
      return;
    }

    this.hub.join(client, session);
    const view = this.president.view(session.code, session.userId);

    if (view) {
      send(client, 'state', view);
    }
  }

  handleDisconnect(client: WebSocket): void {
    this.hub.leave(client);
  }

  @SubscribeMessage('play')
  onPlay(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    this.move(client, (code, userId) => {
      const cardIds = parseCardIds(body);

      if (!cardIds) {
        send(client, 'error', { message: 'Choose 1 to 4 cards of one rank.' });
        return null;
      }

      return this.president.play(code, userId, cardIds);
    });
  }

  @SubscribeMessage('pass')
  onPass(@ConnectedSocket() client: WebSocket): void {
    this.move(client, (code, userId) => this.president.pass(code, userId));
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

    this.hub.publish(session.code, (userId) =>
      this.president.view(session.code, userId),
    );
  }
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
