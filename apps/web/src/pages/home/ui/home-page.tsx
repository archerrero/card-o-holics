import { useQuery } from '@apollo/client/react';
import {
  Alert,
  Chip,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import { ApiInfoDocument } from '@shared/api';
import { SectionPanel } from '@shared/ui';

export function HomePage() {
  const { data, loading, error } = useQuery(ApiInfoDocument);

  if (loading) {
    return <CircularProgress aria-label="Loading API info" />;
  }

  if (error) {
    return <Alert severity="error">{error.message}</Alert>;
  }

  if (!data) {
    return <Alert severity="warning">API info is unavailable.</Alert>;
  }

  return (
    <SectionPanel title="Open table">
      <Stack spacing={2}>
        <Typography color="text.secondary">
          {data.apiInfo.name} · version {data.apiInfo.version}
        </Typography>
        <Typography>
          These contexts registered when the API started. A hand is not dealt
          yet.
        </Typography>
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
          {data.apiInfo.modules.map((moduleName) => (
            <Chip key={moduleName} label={moduleName} variant="outlined" />
          ))}
        </Stack>
      </Stack>
    </SectionPanel>
  );
}
