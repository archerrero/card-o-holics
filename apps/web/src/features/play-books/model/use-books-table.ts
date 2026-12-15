import { useCallback } from 'react';
import { readBooksTable, type BooksTable } from './table.ts';
import { useTableSocket } from '@shared/api';

type BooksConnection = {
  table: BooksTable | null;
  error: string | null;
  ask: (targetId: string, rank: string) => void;
  guess: (count: number) => void;
  nameSuits: (suits: readonly string[]) => void;
};

export function useBooksTable(
  code: string,
  onFinished: () => void,
): BooksConnection {
  const { table, error, send } = useTableSocket(
    '/books',
    code,
    readBooksTable,
    (next) => next.phase === 'finished',
    onFinished,
  );
  const ask = useCallback(
    (targetId: string, rank: string) => {
      send('ask', { targetId, rank });
    },
    [send],
  );
  const guess = useCallback(
    (count: number) => {
      send('guess', { count });
    },
    [send],
  );
  const nameSuits = useCallback(
    (suits: readonly string[]) => {
      send('suits', { suits });
    },
    [send],
  );

  return { table, error, ask, guess, nameSuits };
}
