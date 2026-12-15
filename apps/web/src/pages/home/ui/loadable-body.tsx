import { Alert, CircularProgress, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import type { Loadable } from '../model/loadable.ts';

type LoadableBodyProps<TItem> = {
  state: Loadable<TItem>;
  loadingLabel: string;
  empty: string;
  children: (items: readonly TItem[]) => ReactNode;
};

export function LoadableBody<TItem>({
  state,
  loadingLabel,
  empty,
  children,
}: LoadableBodyProps<TItem>) {
  if (state.status === 'loading') {
    return <CircularProgress size={22} aria-label={loadingLabel} />;
  }

  if (state.status === 'error') {
    return <Alert severity="error">{state.message}</Alert>;
  }

  if (state.items.length === 0) {
    return (
      <Typography color="text.secondary" component="p">
        {empty}
      </Typography>
    );
  }

  return children(state.items);
}
