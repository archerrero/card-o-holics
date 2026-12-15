import { useMutation } from '@apollo/client/react';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  MenuItem,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import { parseRoomSettings, seatChoices } from '@entities/room';
import { errorText, UpdateRoomDocument } from '@shared/api';

export type RoomSettingsTarget = {
  code: string;
  name: string;
  seatCount: number;
  listed: boolean;
  playerCount: number;
  minPlayers: number;
  maxPlayers: number;
};

type RoomSettingsDialogProps = {
  open: boolean;
  room: RoomSettingsTarget | null;
  onClose: () => void;
  onSaved: () => void;
};

type DraftFeedback = {
  severity: 'error';
  text: string;
};

type Draft = {
  requestKey: string;
  name: string;
  seatCount: number;
  listed: boolean;
  feedback: DraftFeedback | null;
};

export function RoomSettingsDialog({
  open,
  room,
  onClose,
  onSaved,
}: RoomSettingsDialogProps) {
  const requestKey = open && room ? room.code : 'closed';
  const [draft, setDraft] = useState<Draft>(() => createDraft(requestKey, room));
  const [pending, setPending] = useState(false);
  const [updateRoom] = useMutation(UpdateRoomDocument);
  const limits = {
    min: room?.minPlayers ?? 2,
    max: room?.maxPlayers ?? 6,
  };
  const choices = seatChoices(room?.playerCount ?? 1, limits);

  if (draft.requestKey !== requestKey) {
    setDraft(createDraft(requestKey, room));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!room) {
      return;
    }

    const parsed = parseRoomSettings(
      {
        name: draft.name,
        seatCount: draft.seatCount,
        listed: draft.listed,
      },
      {
        min: room.minPlayers,
        max: room.maxPlayers,
      },
    );

    if (!parsed.ok) {
      setDraft((current) => ({
        ...current,
        feedback: { severity: 'error', text: parsed.message },
      }));
      return;
    }

    if (parsed.settings.seatCount < room.playerCount) {
      setDraft((current) => ({
        ...current,
        feedback: {
          severity: 'error',
          text: 'This table already has more players than that.',
        },
      }));
      return;
    }

    setPending(true);
    updateRoom({
      variables: {
        code: room.code,
        name: parsed.settings.name,
        seatCount: parsed.settings.seatCount,
        listed: parsed.settings.listed,
      },
    })
      .then(() => {
        onSaved();
      })
      .catch((caught: unknown) => {
        setDraft((current) => ({
          ...current,
          feedback: {
            severity: 'error',
            text: errorText(caught, 'Could not save those settings'),
          },
        }));
      })
      .finally(() => {
        setPending(false);
      });
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={handleSubmit}>
        <DialogTitle
          sx={{
            pt: 3,
            px: 3,
            fontSize: '2rem',
            lineHeight: 1.1,
          }}
        >
          Room settings
        </DialogTitle>
        <DialogContent
          sx={{ display: 'grid', gap: 2, pt: 1, overflow: 'visible' }}
        >
          <TextField
            autoFocus
            label="Room name"
            name="roomName"
            value={draft.name}
            onChange={(event) => {
              const name = event.target.value;
              setDraft((current) => ({ ...current, name, feedback: null }));
            }}
            slotProps={{ htmlInput: { maxLength: 40 } }}
            fullWidth
          />
          <TextField
            select
            label="Seats"
            name="seatCount"
            value={choices.includes(draft.seatCount) ? draft.seatCount : ''}
            onChange={(event) => {
              const seatCount = Number(event.target.value);
              setDraft((current) => ({
                ...current,
                seatCount,
                feedback: null,
              }));
            }}
            fullWidth
          >
            {choices.map((count) => (
              <MenuItem key={count} value={count}>
                {count}
              </MenuItem>
            ))}
          </TextField>
          <Box>
            <FormControlLabel
              control={
                <Switch
                  checked={draft.listed}
                  onChange={(event) => {
                    const listed = event.target.checked;
                    setDraft((current) => ({
                      ...current,
                      listed,
                      feedback: null,
                    }));
                  }}
                />
              }
              label="Show in the lobby"
            />
            <Typography variant="body2" color="text.secondary">
              Turn this off to share the code only.
            </Typography>
          </Box>
          {draft.feedback ? (
            <Alert severity={draft.feedback.severity}>{draft.feedback.text}</Alert>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button type="button" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={pending || !room}>
            Save settings
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function createDraft(requestKey: string, room: RoomSettingsTarget | null): Draft {
  return {
    requestKey,
    name: room?.name ?? '',
    seatCount: room?.seatCount ?? 6,
    listed: room?.listed ?? true,
    feedback: null,
  };
}
