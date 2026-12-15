import { Box } from '@mui/material';
import type { ReactNode } from 'react';

type CardStripProps = {
  children: ReactNode;
  label?: string;
  lift?: boolean;
  gap?: number | { xs: number; sm: number };
};

export function CardStrip({
  children,
  label,
  lift = false,
  gap = 1,
}: CardStripProps) {
  return (
    <Box
      sx={{
        maxWidth: '100%',
        minWidth: 0,
        overflowX: 'auto',
        overscrollBehaviorX: 'contain',
      }}
    >
      <Box
        role={label ? 'list' : undefined}
        aria-label={label}
        sx={{
          display: 'flex',
          gap,
          alignItems: 'center',
          justifyContent: 'center',
          width: 'max-content',
          minWidth: '100%',
          pt: lift ? 2 : 0.25,
          pb: lift ? 1 : 0.5,
          px: lift ? 1.25 : 0.25,
        }}
      >
        {children}
      </Box>
    </Box>
  );
}
