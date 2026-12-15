import { useQuery } from '@apollo/client/react';
import {
  Alert,
  Button,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import { AuthOptionsDocument, errorText, postJson } from '@shared/api';
import { SectionPanel } from '@shared/ui';
import { openGooglePopup } from '../model/google-popup.ts';
import { signInError, signUpError } from '../model/sign-in-form.ts';

type SignInPanelProps = {
  notice: string | null;
  onDismissNotice: () => void;
  onSignedIn: () => Promise<unknown>;
};

type Mode = 'sign-in' | 'create';

export function SignInPanel({
  notice,
  onDismissNotice,
  onSignedIn,
}: SignInPanelProps) {
  const authOptions = useQuery(AuthOptionsDocument);
  const [mode, setMode] = useState<Mode>('sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const google = authOptions.data?.authOptions.google ?? false;
  const creating = mode === 'create';

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit().catch((caught: unknown) => {
      setError(errorText(caught, 'Could not sign in'));
      setPending(false);
    });
  }

  async function submit() {
    const problem = creating
      ? signUpError(email, password, nickname)
      : signInError(email, password);

    if (problem) {
      setError(problem);
      return;
    }

    setPending(true);
    setError(null);

    try {
      await postJson(creating ? '/auth/sign-up' : '/auth/sign-in', {
        email,
        password,
        ...(creating ? { nickname } : {}),
      });
      await onSignedIn();
    } catch (caught: unknown) {
      setError(errorText(caught, 'Could not sign in'));
    } finally {
      setPending(false);
    }
  }

  function continueWithGoogle() {
    googleSignIn().catch((caught: unknown) => {
      setError(errorText(caught, 'Google sign-in failed'));
      setPending(false);
    });
  }

  async function googleSignIn() {
    setPending(true);
    setError(null);
    const result = await openGooglePopup(false);

    if (result.status === 'success') {
      try {
        await onSignedIn();
      } catch (caught: unknown) {
        setError(errorText(caught, 'Could not load your account'));
      }
    } else if (result.status === 'error') {
      setError(result.error);
    } else if (result.status === 'blocked') {
      setError('Allow pop-ups to continue with Google.');
    }

    setPending(false);
  }

  return (
    <SectionPanel
      eyebrow="Account"
      title={creating ? 'Create your seat' : 'Welcome back'}
      description="Your nickname is what the table sees. Sign in with Google, or use email and a password."
    >
      <Stack spacing={2}>
        {notice ? (
          <Alert severity="error" onClose={onDismissNotice}>
            {notice}
          </Alert>
        ) : null}
        {google ? (
          <Button
            variant="outlined"
            size="large"
            disabled={pending}
            onClick={continueWithGoogle}
            sx={{ minHeight: 52 }}
          >
            Continue with Google
          </Button>
        ) : (
          <Typography color="text.secondary" variant="body2">
            Google sign-in isn’t set up on this server yet.
          </Typography>
        )}
        <Typography
          variant="overline"
          sx={{ textAlign: 'center', color: 'text.secondary' }}
        >
          or email
        </Typography>
        <Stack component="form" spacing={2} onSubmit={handleSubmit}>
          {creating ? (
            <TextField
              label="Nickname"
              name="nickname"
              autoComplete="nickname"
              value={nickname}
              onChange={(event) => {
                setNickname(event.target.value);
                setError(null);
              }}
              slotProps={{ htmlInput: { maxLength: 24 } }}
              fullWidth
            />
          ) : null}
          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setError(null);
            }}
            slotProps={{ htmlInput: { maxLength: 254 } }}
            fullWidth
          />
          <TextField
            label="Password"
            name="password"
            type="password"
            autoComplete={creating ? 'new-password' : 'current-password'}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setError(null);
            }}
            helperText={creating ? 'At least 8 characters.' : undefined}
            slotProps={{ htmlInput: { maxLength: 128 } }}
            fullWidth
          />
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Button
            type="submit"
            variant="contained"
            size="large"
            disabled={pending}
            sx={{ minHeight: 52 }}
          >
            {creating ? 'Create account' : 'Sign in'}
          </Button>
        </Stack>
        <Button
          type="button"
          onClick={() => {
            setMode(creating ? 'sign-in' : 'create');
            setError(null);
          }}
        >
          {creating ? 'Already have an account? Sign in' : 'New here? Create an account'}
        </Button>
      </Stack>
    </SectionPanel>
  );
}
