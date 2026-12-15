import { Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { SectionPanel } from '@shared/ui';

export function NotFoundPage() {
  return (
    <SectionPanel title="Page not found">
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        This page isn’t here.
      </Typography>
      <Button component={RouterLink} to="/" variant="contained">
        Back home
      </Button>
    </SectionPanel>
  );
}
