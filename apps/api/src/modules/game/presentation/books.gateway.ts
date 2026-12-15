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
  BOOKS_UPDATED,
  EventBus,
  type BooksUpdatedPayload,
} from '../../../infrastructure/events/index.js';
import { suits } from '../cards/deck.js';
import { BooksService } from '../application/books.service.js';
import { openSeat, SeatHub, send } from './seat-hub.js';

@WebSocketGateway({ path: '/books' })
@Injectable()
export class BooksGateway
  implements OnGatewayConnection, OnGatewayDisconnect, OnModuleInit
{
  private readonly hub = new SeatHub();

  constructor(
    private readonly wsAuth: WsAuthenticator,
    private readonly books: BooksService,
    private readonly events: EventBus,
  ) {}

  onModuleInit(): void {
    this.events.subscribe<BooksUpdatedPayload>(BOOKS_UPDATED, (event) => {
      this.hub.publish(event.payload.code, (userId) =>
        this.books.view(event.payload.code, userId),
      );
    });
  }

  async handleConnection(
    client: WebSocket,
    request: IncomingMessage,
  ): Promise<void> {
    const session = await openSeat(
      this.wsAuth,
      client,
      request,
      (code, userId) => this.books.view(code, userId) !== null,
    );

    if (!session) {
      return;
    }

    this.hub.join(client, session);
    const view = this.books.view(session.code, session.userId);

    if (view) {
      send(client, 'state', view);
    }
  }

  handleDisconnect(client: WebSocket): void {
    this.hub.leave(client);
  }

  @SubscribeMessage('ask')
  onAsk(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    this.move(client, (code, userId) => {
      const ask = parseAsk(body);

      if (!ask) {
        send(client, 'error', { message: 'Choose a player and a rank you hold.' });
        return null;
      }

      return this.books.ask(code, userId, ask.targetId, ask.rank);
    });
  }

  @SubscribeMessage('guess')
  onGuess(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    this.move(client, (code, userId) => {
      const count = parseCount(body);

      if (count === null) {
        send(client, 'error', { message: 'Guess 1, 2, or 3.' });
        return null;
      }

      return this.books.guess(code, userId, count);
    });
  }

  @SubscribeMessage('suits')
  onSuits(
    @ConnectedSocket() client: WebSocket,
    @MessageBody() body: unknown,
  ): void {
    this.move(client, (code, userId) => {
      const named = parseSuits(body);

      if (!named) {
        send(client, 'error', { message: 'Name each of those suits once.' });
        return null;
      }

      return this.books.name(code, userId, named);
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
    }
  }
}

function parseAsk(body: unknown): { targetId: string; rank: string } | null {
  if (typeof body !== 'object' || body === null) {
    return null;
  }

  if (!('targetId' in body) || !('rank' in body)) {
    return null;
  }

  if (typeof body.targetId !== 'string' || body.targetId.length === 0) {
    return null;
  }

  if (typeof body.rank !== 'string' || body.rank.length === 0) {
    return null;
  }

  return { targetId: body.targetId, rank: body.rank };
}

function parseCount(body: unknown): number | null {
  if (typeof body !== 'object' || body === null || !('count' in body)) {
    return null;
  }

  return body.count === 1 || body.count === 2 || body.count === 3
    ? body.count
    : null;
}

function parseSuits(body: unknown): string[] | null {
  if (typeof body !== 'object' || body === null || !('suits' in body)) {
    return null;
  }

  if (!Array.isArray(body.suits) || body.suits.length === 0) {
    return null;
  }

  if (
    !body.suits.every(
      (suit) => typeof suit === 'string' && (suits as readonly string[]).includes(suit),
    )
  ) {
    return null;
  }

  return body.suits;
}
