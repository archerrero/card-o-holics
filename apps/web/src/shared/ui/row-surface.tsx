import { Box } from '@mui/material';
import type { ReactNode } from 'react';

type RowSurfaceProps = {
  children: ReactNode;
};

export function RowSurface({ children }: RowSurfaceProps) {
  return (
    <Box
      component="li"
      sx={{
        position: 'relative',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 1.5,
        p: 1.75,
        borderRadius: '16px',
        border: '1px solid rgba(28, 25, 23, 0.08)',
        backgroundColor: '#faf8f5',
        transition:
          'background-color 180ms ease, border-color 180ms ease, transform 180ms ease',
        '@media (hover: hover)': {
          '&:hover': {
            backgroundColor: '#ffffff',
            borderColor: 'rgba(255, 90, 54, 0.45)',
            transform: 'translateY(-1px)',
          },
        },
      }}
    >
      {children}
    </Box>
  );
}
