import { Typography } from '@mui/material';
import { SectionPanel } from '@shared/ui';

export function GamePage() {
  return (
    <SectionPanel title="No hand yet">
      <Typography color="text.secondary">
        The game context is registered. Dealing cards comes later.
      </Typography>
    </SectionPanel>
  );
}
