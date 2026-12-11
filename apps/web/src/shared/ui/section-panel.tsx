import { Paper, Typography } from '@mui/material';
import type { ReactNode } from 'react';

type SectionPanelProps = {
  title: string;
  children: ReactNode;
};

export function SectionPanel({ title, children }: SectionPanelProps) {
  return (
    <Paper
      elevation={0}
      sx={{
        p: { xs: 2.5, sm: 4 },
        border: '1px solid rgba(224, 177, 90, 0.28)',
        boxShadow: '0 18px 50px rgba(0, 0, 0, 0.28)',
      }}
    >
      <Typography variant="h4" component="h2" sx={{ mb: 2 }}>
        {title}
      </Typography>
      {children}
    </Paper>
  );
}
