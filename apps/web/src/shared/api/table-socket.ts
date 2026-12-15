import { useCallback, useEffect, useRef, useState } from 'react';

type TableSocket<T> = {
  table: T | null;
  error: string | null;
  send: (event: string, data?: unknown) => void;
};

export function useTableSocket<T>(
  path: string,
  code: string,
  accept: (value: unknown) => T | null,
  finished: (table: T) => boolean,
  onFinished: () => void,
): TableSocket<T> {
  const [table, setTable] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<WebSocket | null>(null);
  const acceptRef = useRef(accept);
  const finishedRef = useRef(finished);
  const onFinishedRef = useRef(onFinished);

  useEffect(() => {
    acceptRef.current = accept;
    finishedRef.current = finished;
    onFinishedRef.current = onFinished;
  }, [accept, finished, onFinished]);

  useEffect(() => {
    let stopped = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let socket: WebSocket | null = null;

    const connect = () => {
      socket = new WebSocket(tableSocketUrl(path, code));
      socketRef.current = socket;

      socket.onopen = () => {
        if (!stopped) {
          setError(null);
        }
      };

      socket.onmessage = (event) => {
        if (stopped || typeof event.data !== 'string') {
          return;
        }

        const message = readMessage(event.data, acceptRef.current);

        if (message?.event === 'state') {
          setTable(message.data);
          setError(null);

          if (finishedRef.current(message.data)) {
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
  }, [code, path]);

  const send = useCallback((event: string, data?: unknown) => {
    const socket = socketRef.current;

    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return;
    }

    socket.send(JSON.stringify({ event, data: data ?? {} }));
  }, []);

  return { table, error, send };
}

function tableSocketUrl(path: string, code: string): string {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';

  return `${protocol}//${window.location.host}${path}?code=${encodeURIComponent(code)}`;
}

type ServerMessage<T> =
  | { event: 'state'; data: T }
  | { event: 'error'; data: { message: string } };

function readMessage<T>(
  raw: string,
  accept: (value: unknown) => T | null,
): ServerMessage<T> | null {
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

    if (parsed.event === 'state' && 'data' in parsed) {
      const data = accept(parsed.data);

      if (data) {
        return { event: 'state', data };
      }

      return {
        event: 'error',
        data: { message: 'The table sent a state this screen cannot read.' },
      };
    }
  } catch {
    return null;
  }

  return null;
}
