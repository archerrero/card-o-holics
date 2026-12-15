import { Box, Button, Typography } from '@mui/material';
import { useEffect } from 'react';
import { Link as RouterLink } from 'react-router';

export function GoogleReturnPage() {
  useEffect(() => {
    const error = new URLSearchParams(window.location.search).get('error');
    const payload = {
      source: 'card-o-holics-google',
      status: error ? 'error' : 'success',
      ...(error ? { error } : {}),
    };

    if (window.opener) {
      window.opener.postMessage(payload, window.location.origin);
      window.close();
      return;
    }

    const next = error
      ? `/account?googleError=${encodeURIComponent(error)}`
      : '/account';
    window.location.replace(next);
  }, []);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        px: 3,
        textAlign: 'center',
      }}
    >
      <Box>
        <Typography variant="h5" component="h1">
          Finishing Google sign-in
        </Typography>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          You can close this window.
        </Typography>
        <Button component={RouterLink} to="/account" sx={{ mt: 2 }}>
          Back to your account
        </Button>
      </Box>
    </Box>
  );
}
