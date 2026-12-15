import { useMutation } from '@apollo/client/react';
import { Alert, Box, Button, TextField } from '@mui/material';
import { useState, type FormEvent } from 'react';
import { errorText, JoinRoomDocument } from '@shared/api';
import { joinRoom, normalizeInviteCode } from '../model/join-room.ts';

type JoinFeedback = {
  severity: 'error' | 'success';
  text: string;
};

type JoinRoomFormProps = {
  code: string;
  disabled?: boolean;
  onCodeChange: (code: string) => void;
  onJoined: (code: string) => void;
};

export function JoinRoomForm({
  code,
  disabled = false,
  onCodeChange,
  onJoined,
}: JoinRoomFormProps) {
  const [feedback, setFeedback] = useState<JoinFeedback | null>(null);
  const [feedbackCode, setFeedbackCode] = useState(code);
  const [pending, setPending] = useState(false);
  const [joinRoomMutation] = useMutation(JoinRoomDocument);

  if (feedbackCode !== code) {
    setFeedbackCode(code);
    setFeedback(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (disabled) {
      return;
    }

    submit().catch((caught: unknown) => {
      setPending(false);
      setFeedback({
        severity: 'error',
        text: errorText(caught, 'Could not join that room'),
      });
    });
  }

  async function submit() {
    const result = joinRoom(code);

    if (result.status === 'invalid') {
      setFeedback({ severity: 'error', text: result.message });
      return;
    }

    setPending(true);

    try {
      await joinRoomMutation({ variables: { code: result.code } });
      onJoined(result.code);
    } catch (caught: unknown) {
      setFeedback({
        severity: 'error',
        text: errorText(caught, 'Could not join that room'),
      });
    } finally {
      setPending(false);
    }
  }

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ flex: 1, width: '100%', minWidth: 0 }}>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { sm: 'center' },
          gap: 1,
          minHeight: 52,
          py: 0.75,
          px: { xs: 1, sm: 0.75 },
          pl: { sm: 2.25 },
          borderRadius: { xs: 4, sm: 999 },
          border: '1px solid rgba(28, 25, 23, 0.1)',
          backgroundColor: '#ffffff',
          boxShadow: '0 1px 2px rgba(28, 25, 23, 0.04)',
        }}
      >
        <TextField
          variant="standard"
          name="inviteCode"
          value={code}
          onChange={(event) => {
            onCodeChange(normalizeInviteCode(event.target.value));
          }}
          placeholder="Invitation code"
          autoComplete="off"
          fullWidth
          disabled={disabled}
          slotProps={{
            input: { disableUnderline: true },
            htmlInput: {
              'aria-label': 'Invitation code',
              maxLength: 6,
              autoCapitalize: 'characters',
              spellCheck: false,
            },
          }}
          sx={{
            flex: 1,
            '& .MuiInputBase-input': {
              py: 1,
              fontWeight: 650,
              letterSpacing: '0.14em',
            },
            '& .MuiInputBase-input::placeholder': {
              letterSpacing: '0.01em',
              fontWeight: 500,
              opacity: 0.7,
            },
          }}
        />
        <Button
          type="submit"
          variant="contained"
          disabled={pending || disabled}
          sx={{ flexShrink: 0, minHeight: 40, px: 2.5 }}
        >
          Join room
        </Button>
      </Box>
      {feedback ? (
        <Alert severity={feedback.severity} sx={{ mt: 1.5, borderRadius: 3 }}>
          {feedback.text}
        </Alert>
      ) : null}
    </Box>
  );
}
