import { useCallback } from 'react';
import { readHeartsTable, type HeartsTable } from './table.ts';
import { useTableSocket } from '@shared/api';

type HeartsConnection = {
  table: HeartsTable | null;
  error: string | null;
  pass: (cardIds: readonly string[]) => void;
  play: (cardId: string) => void;
};

export function useHeartsTable(
  code: string,
  onFinished: () => void,
): HeartsConnection {
  const { table, error, send } = useTableSocket(
    '/hearts',
    code,
    readHeartsTable,
    (table) => table.phase === 'finished',
    onFinished,
  );
  const pass = useCallback(
    (cardIds: readonly string[]) => {
      send('pass', { cardIds });
    },
    [send],
  );
  const play = useCallback(
    (cardId: string) => {
      send('play', { cardId });
    },
    [send],
  );

  return { table, error, pass, play };
}
