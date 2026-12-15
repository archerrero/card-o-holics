import { Chip } from '@mui/material';

export function BetaLabel() {
  return (
    <Chip
      size="small"
      variant="outlined"
      label="Beta"
      sx={{
        height: 22,
        flexShrink: 0,
        color: 'text.secondary',
        fontSize: '0.68rem',
        letterSpacing: '0.08em',
        textTransform: 'uppercase',
        '& .MuiChip-label': { px: 0.9 },
      }}
    />
  );
}
