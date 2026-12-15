import { useCallback } from 'react';
import { readPresidentTable, type PresidentTable } from './table.ts';
import { useTableSocket } from '@shared/api';

type PresidentConnection = {
  table: PresidentTable | null;
  error: string | null;
  play: (cardIds: readonly string[]) => void;
  pass: () => void;
};

export function usePresidentTable(
  code: string,
  onFinished: () => void,
): PresidentConnection {
  const { table, error, send } = useTableSocket(
    '/president',
    code,
    readPresidentTable,
    (next) => next.phase === 'finished',
    onFinished,
  );
  const play = useCallback(
    (cardIds: readonly string[]) => {
      send('play', { cardIds });
    },
    [send],
  );
  const pass = useCallback(() => {
    send('pass');
  }, [send]);

  return { table, error, play, pass };
}
