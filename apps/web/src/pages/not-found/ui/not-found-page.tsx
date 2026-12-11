import { Button, Typography } from '@mui/material';
import { Link as RouterLink } from 'react-router';
import { SectionPanel } from '@shared/ui';

export function NotFoundPage() {
  return (
    <SectionPanel title="Page not found">
      <Typography color="text.secondary" sx={{ mb: 2 }}>
        That address is not one of the tables.
      </Typography>
      <Button component={RouterLink} to="/" variant="contained">
        Back to the table
      </Button>
    </SectionPanel>
  );
}
