import { Typography } from '@mui/material';
import { SectionPanel } from '@shared/ui';

export function LobbyPage() {
  return (
    <SectionPanel title="Lobby">
      <Typography color="text.secondary">
        No tables yet. Creating and joining a room comes next.
      </Typography>
    </SectionPanel>
  );
}
