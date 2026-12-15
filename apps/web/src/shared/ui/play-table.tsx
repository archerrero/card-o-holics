import { Alert, Box, Stack, Typography } from '@mui/material';
import type { ReactNode } from 'react';
import { seatSurfaceSx } from './seat-surface.ts';

export type PlaySeat = {
  id: string;
  label: string;
  detail: string;
  active: boolean;
};

type PlayTableProps = {
  error: string | null;
  notice: string | null;
  seats: readonly PlaySeat[];
  center: ReactNode;
  actions: ReactNode;
  children: ReactNode;
};

export function PlayTable({
  error,
  notice,
  seats,
  center,
  actions,
  children,
}: PlayTableProps) {
  return (
    <Stack spacing={2} sx={{ flex: 1, minWidth: 0, width: '100%' }}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {notice ? <Typography color="text.secondary">{notice}</Typography> : null}
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
        {seats.map((seat) => (
          <Box
            key={seat.id}
            sx={{
              ...seatSurfaceSx,
              minWidth: 132,
              px: 1.5,
              py: 1,
              borderColor: seat.active ? 'primary.main' : 'rgba(28, 25, 23, 0.08)',
              backgroundColor: seat.active
                ? 'rgba(255, 90, 54, 0.06)'
                : '#faf8f5',
            }}
          >
            <Typography sx={{ fontWeight: 700 }}>{seat.label}</Typography>
            <Typography variant="body2" color="text.secondary">
              {seat.detail}
            </Typography>
          </Box>
        ))}
      </Box>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 1,
          alignItems: 'flex-end',
          minHeight: 108,
        }}
      >
        {center}
      </Box>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, alignItems: 'flex-end' }}>
        {children}
      </Box>
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
        {actions}
      </Stack>
    </Stack>
  );
}
