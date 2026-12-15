import type { DomainEvent } from './domain-event.js';

export const BOOKS_UPDATED = 'books.updated';

export type BooksUpdatedPayload = {
  code: string;
};

export function booksUpdatedEvent(
  payload: BooksUpdatedPayload,
): DomainEvent<BooksUpdatedPayload> {
  return {
    name: BOOKS_UPDATED,
    payload,
    occurredAt: new Date(),
  };
}
