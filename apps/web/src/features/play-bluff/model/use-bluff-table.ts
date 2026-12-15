import { useCallback, useEffect, useRef, useState } from 'react';
import {
  isClaimRank,
  type BluffTable,
  type PlayingCardData,
} from '@entities/bluff';
import {
  revealIdentity,
  revealNews,
  type RevealNews,
} from './reveal-notice.ts';

type TableStatus = 'connecting' | 'open' | 'closed';

type BluffConnection = {
  table: BluffTable | null;
  news: RevealNews | null;
  status: TableStatus;
  error: string | null;
  play: (cardIds: readonly string[], rank: string) => void;
  bluff: (cardId: string) => void;
};

export function useBluffTable(
  code: string,
  onFinished: () => void,
): BluffConnection {
  const [table, setTable] = useState<BluffTable | null>(null);
  const [news, setNews] = useState<RevealNews | null>(null);
  const [status, setStatus] = useState<TableStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const tableRef = useRef<BluffTable | null>(null);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    onFinishedRef.current = onFinished;
  }, [onFinished]);

  useEffect(() => {
    let stopped = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let socket: WebSocket | null = null;

    tableRef.current = null;

    const connect = () => {
      socket = new WebSocket(bluffSocketUrl(code));
      socketRef.current = socket;

      socket.onopen = () => {
        if (!stopped) {
          setStatus('open');
        }
      };

      socket.onmessage = (event) => {
        if (stopped || typeof event.data !== 'string') {
          return;
        }

        const message = readMessage(event.data);

        if (message?.event === 'state') {
          const previous = tableRef.current;
          const reveal = message.data.reveal;
          tableRef.current = message.data;

          if (previous && reveal) {
            const id = revealIdentity(reveal);
            const previousId = previous.reveal
              ? revealIdentity(previous.reveal)
              : null;

            if (id !== previousId) {
              setNews(
                revealNews(
                  message.data.players,
                  message.data.you.id,
                  reveal,
                ),
              );
            }
          }

          setTable(message.data);
          setError(null);

          if (message.data.phase === 'finished') {
            onFinishedRef.current();
          }
        }

        if (message?.event === 'error') {
          setError(message.data.message);
        }
      };

      socket.onclose = (event) => {
        if (stopped) {
          return;
        }

        setStatus('closed');

        if (event.code === 1008) {
          return;
        }

        retry = setTimeout(connect, 1200);
      };
    };

    connect();

    return () => {
      stopped = true;

      if (retry) {
        clearTimeout(retry);
      }

      socket?.close();
      socketRef.current = null;
    };
  }, [code]);

  const play = useCallback((cardIds: readonly string[], rank: string) => {
    send(socketRef.current, 'play', { cardIds, rank });
  }, []);

  const bluff = useCallback((cardId: string) => {
    send(socketRef.current, 'bluff', { cardId });
  }, []);

  return { table, news, status, error, play, bluff };
}

function send(socket: WebSocket | null, event: string, data: unknown): void {
  if (!socket || socket.readyState !== WebSocket.OPEN) {
    return;
  }

  socket.send(JSON.stringify({ event, data }));
}

function bluffSocketUrl(code: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

  return `${protocol}//${window.location.host}/bluff?code=${encodeURIComponent(code)}`;
}

type ServerMessage =
  | { event: 'state'; data: BluffTable }
  | { event: 'error'; data: { message: string } };

function readMessage(raw: string): ServerMessage | null {
  try {
    const parsed: unknown = JSON.parse(raw);

    if (typeof parsed !== 'object' || parsed === null || !('event' in parsed)) {
      return null;
    }

    if (parsed.event === 'error' && 'data' in parsed) {
      const data = parsed.data;

      if (
        typeof data === 'object' &&
        data !== null &&
        'message' in data &&
        typeof data.message === 'string'
      ) {
        return { event: 'error', data: { message: data.message } };
      }
    }

    if (parsed.event === 'state' && 'data' in parsed && isTable(parsed.data)) {
      return { event: 'state', data: parsed.data };
    }
  } catch {
    return null;
  }

  return null;
}

function isTable(value: unknown): value is BluffTable {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const table = value as BluffTable;

  return (
    typeof table.you?.id === 'string' &&
    Array.isArray(table.you.hand) &&
    table.you.hand.every(isCard) &&
    Array.isArray(table.players) &&
    typeof table.pileCount === 'number' &&
    typeof table.currentPlayerId === 'string' &&
    (table.phase === 'lead' ||
      table.phase === 'answer' ||
      table.phase === 'finished') &&
    isClaimRank(table.suggestedRank) &&
    typeof table.canPlay === 'boolean' &&
    typeof table.canBluff === 'boolean' &&
    Array.isArray(table.discarded) &&
    table.discarded.every(isCard) &&
    Array.isArray(table.buried) &&
    table.buried.every(isPileCard) &&
    (table.claim === null || isClaim(table.claim))
  );
}

function isClaim(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const claim = value as BluffTable['claim'];

  return (
    claim !== null &&
    typeof claim.playerId === 'string' &&
    isClaimRank(claim.rank) &&
    typeof claim.count === 'number' &&
    Array.isArray(claim.cards) &&
    claim.cards.every(isPileCard)
  );
}

function isPileCard(value: unknown): boolean {
  if (typeof value !== 'object' || value === null || !('id' in value)) {
    return false;
  }

  const slot = value as { id: unknown; card: unknown };

  return (
    typeof slot.id === 'string' && (slot.card === null || isCard(slot.card))
  );
}

function isCard(value: unknown): value is PlayingCardData {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const card = value as PlayingCardData;

  return (
    typeof card.id === 'string' &&
    typeof card.suit === 'string' &&
    typeof card.rank === 'string'
  );
}
