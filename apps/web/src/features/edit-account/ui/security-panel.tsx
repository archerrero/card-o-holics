import {
  Alert,
  Button,
  Chip,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import type { Account } from '@entities/account';
import { errorText, postJson } from '@shared/api';
import { SectionPanel } from '@shared/ui';

type SecurityPanelProps = {
  account: Account;
  googleEnabled: boolean;
  onConnectGoogle: () => Promise<string | null>;
  onChanged: () => Promise<unknown>;
};

export function SecurityPanel({
  account,
  googleEnabled,
  onConnectGoogle,
  onChanged,
}: SecurityPanelProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function handlePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    savePassword().catch((caught: unknown) => {
      setError(errorText(caught, 'Could not update your password'));
      setPending(false);
    });
  }

  async function savePassword() {
    if (nextPassword.length < 8 || nextPassword.length > 128) {
      setError('Use a password between 8 and 128 characters.');
      return;
    }

    if (nextPassword !== confirmPassword) {
      setError('Those passwords don’t match.');
      return;
    }

    if (account.hasPassword && currentPassword.length === 0) {
      setError('Enter your current password.');
      return;
    }

    setPending(true);
    setError(null);
    setNotice(null);

    try {
      await postJson('/auth/password', {
        currentPassword: account.hasPassword ? currentPassword : undefined,
        nextPassword,
      });
      setCurrentPassword('');
      setNextPassword('');
      setConfirmPassword('');
      await onChanged();
      setNotice(account.hasPassword ? 'Password updated.' : 'Password saved.');
    } catch (caught: unknown) {
      setError(errorText(caught, 'Could not update your password'));
    } finally {
      setPending(false);
    }
  }

  function connectGoogle() {
    setPending(true);
    setError(null);
    onConnectGoogle()
      .then((message) => {
        setError(message);
        setPending(false);
      })
      .catch((caught: unknown) => {
        setError(errorText(caught, 'Could not connect Google'));
        setPending(false);
      });
  }

  function signOut() {
    setPending(true);
    postJson('/auth/sign-out', {})
      .then(() => onChanged())
      .catch((caught: unknown) => {
        setError(errorText(caught, 'Could not sign out'));
        setPending(false);
      });
  }

  return (
    <SectionPanel
      heading="section"
      title="Sign-in"
      description="Email stays with the account. Add Google or a password so you can get back in."
    >
      <Stack spacing={2}>
        <TextField
          label="Email"
          value={account.email}
          disabled
          fullWidth
        />
        {account.googleConnected ? (
          <Chip label="Google connected" variant="outlined" />
        ) : null}
        {googleEnabled && !account.googleConnected ? (
          <Button
            variant="outlined"
            disabled={pending}
            onClick={connectGoogle}
          >
            Connect Google
          </Button>
        ) : null}
        <Stack component="form" spacing={2} onSubmit={handlePassword}>
          <Typography variant="subtitle2">
            {account.hasPassword ? 'Change password' : 'Set a password'}
          </Typography>
          {account.hasPassword ? (
            <TextField
              label="Current password"
              type="password"
              name="currentPassword"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => {
                setCurrentPassword(event.target.value);
                setError(null);
              }}
              slotProps={{ htmlInput: { maxLength: 128 } }}
              fullWidth
            />
          ) : null}
          <TextField
            label="New password"
            type="password"
            name="newPassword"
            autoComplete="new-password"
            value={nextPassword}
            onChange={(event) => {
              setNextPassword(event.target.value);
              setError(null);
            }}
            helperText="At least 8 characters."
            slotProps={{ htmlInput: { maxLength: 128 } }}
            fullWidth
          />
          <TextField
            label="Confirm password"
            type="password"
            name="confirmPassword"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              setError(null);
            }}
            slotProps={{ htmlInput: { maxLength: 128 } }}
            fullWidth
          />
          <Button type="submit" variant="contained" disabled={pending}>
            {account.hasPassword ? 'Update password' : 'Save password'}
          </Button>
        </Stack>
        {error ? <Alert severity="error">{error}</Alert> : null}
        {notice ? <Alert severity="success">{notice}</Alert> : null}
        <Button variant="text" disabled={pending} onClick={signOut}>
          Sign out
        </Button>
      </Stack>
    </SectionPanel>
  );
}
