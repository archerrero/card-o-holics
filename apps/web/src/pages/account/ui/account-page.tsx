import { useQuery } from '@apollo/client/react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import { useSearchParams } from 'react-router';
import { useAccount } from '@entities/account';
import { ProfileForm, SecurityPanel } from '@features/edit-account';
import { AdminPanel } from '@features/manage-admins';
import { BotPanel } from '@features/manage-bots';
import { openGooglePopup, SignInPanel } from '@features/sign-in';
import { AuthOptionsDocument } from '@shared/api';

export function AccountPage() {
  const accountState = useAccount();
  const authOptions = useQuery(AuthOptionsDocument);
  const [params, setParams] = useSearchParams();
  const googleError = params.get('googleError');

  function dismissNotice() {
    setParams({}, { replace: true });
  }

  if (accountState.status === 'loading') {
    return <CircularProgress aria-label="Loading account" />;
  }

  if (accountState.status === 'error') {
    return (
      <Alert
        severity="error"
        action={
          <Button
            color="inherit"
            onClick={() => {
              accountState.refetch().catch(() => undefined);
            }}
          >
            Try again
          </Button>
        }
      >
        {accountState.message}
      </Alert>
    );
  }

  if (!accountState.account) {
    return (
      <Box sx={{ maxWidth: 520, mx: 'auto' }}>
        <SignInPanel
          notice={googleError}
          onDismissNotice={dismissNotice}
          onSignedIn={accountState.refetch}
        />
      </Box>
    );
  }

  const account = accountState.account;

  async function connectGoogle(): Promise<string | null> {
    const result = await openGooglePopup(true);

    if (result.status === 'success') {
      await accountState.refetch();
      return null;
    }

    if (result.status === 'error') {
      return result.error;
    }

    if (result.status === 'blocked') {
      return 'Allow pop-ups to connect Google.';
    }

    return null;
  }

  return (
    <Stack spacing={{ xs: 3, md: 4 }}>
      <Box>
        <Typography variant="overline" sx={{ color: 'primary.main' }}>
          Account
        </Typography>
        <Stack
          direction="row"
          spacing={1.5}
          sx={{ alignItems: 'center', mt: 0.5 }}
        >
          <Typography variant="h4" component="h2">
            {account.nickname}
          </Typography>
          {account.admin ? (
            <Chip label="Admin" color="primary" size="small" />
          ) : null}
        </Stack>
        <Typography color="text.secondary" sx={{ mt: 1 }}>
          Member since {memberSince(account.createdAt)}
        </Typography>
      </Box>
      {googleError ? (
        <Alert severity="error" onClose={dismissNotice}>
          {googleError}
        </Alert>
      ) : null}
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'start',
          gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1.15fr) minmax(280px, 0.85fr)' },
        }}
      >
        <ProfileForm account={account} onSaved={accountState.refetch} />
        <SecurityPanel
          account={account}
          googleEnabled={authOptions.data?.authOptions.google ?? false}
          onConnectGoogle={connectGoogle}
          onChanged={accountState.refetch}
        />
      </Box>
      {account.admin ? <AdminPanel /> : null}
      {account.admin ? <BotPanel /> : null}
    </Stack>
  );
}

function memberSince(iso: string): string {
  const date = new Date(iso);

  if (Number.isNaN(date.getTime())) {
    return 'today';
  }

  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    year: 'numeric',
  }).format(date);
}
