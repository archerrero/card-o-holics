import { useCallback } from 'react';
import { readSpadesTable, type SpadesTable } from './table.ts';
import { useTableSocket } from '@shared/api';

type SpadesConnection = {
  table: SpadesTable | null;
  error: string | null;
  bid: (amount: number) => void;
  play: (cardId: string) => void;
};

export function useSpadesTable(
  code: string,
  onFinished: () => void,
): SpadesConnection {
  const { table, error, send } = useTableSocket(
    '/spades',
    code,
    readSpadesTable,
    (next) => next.phase === 'finished',
    onFinished,
  );
  const bid = useCallback(
    (amount: number) => {
      send('bid', { bid: amount });
    },
    [send],
  );
  const play = useCallback(
    (cardId: string) => {
      send('play', { cardId });
    },
    [send],
  );

  return { table, error, bid, play };
}
