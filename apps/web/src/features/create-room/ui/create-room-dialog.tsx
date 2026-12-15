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
import { seatChoices } from '@entities/room';
import { CreateRoomDocument, errorText } from '@shared/api';
import { BetaLabel } from '@shared/ui';
import { createRoom, resolveGameId } from '../model/create-room.ts';

export type CreateRoomGameOption = {
  id: string;
  title: string;
  minPlayers: number;
  maxPlayers: number;
  playable?: boolean;
  beta?: boolean;
};

type CreateRoomDialogProps = {
  open: boolean;
  games: readonly CreateRoomGameOption[];
  initialGameId: string | null;
  onClose: () => void;
  onCreated: (code: string) => void;
};

type DraftFeedback = {
  severity: 'error' | 'success';
  text: string;
};

type Draft = {
  requestKey: string;
  name: string;
  gameId: string;
  seatCount: number;
  listed: boolean;
  permanent: boolean;
  feedback: DraftFeedback | null;
};

export function CreateRoomDialog({
  open,
  games,
  initialGameId,
  onClose,
  onCreated,
}: CreateRoomDialogProps) {
  const requestKey = open ? (initialGameId ?? 'next-open-game') : 'closed';
  const [draft, setDraft] = useState<Draft>(() =>
    createDraft(requestKey, initialGameId, games),
  );
  const [pending, setPending] = useState(false);
  const [createRoomMutation] = useMutation(CreateRoomDocument);

  if (draft.requestKey !== requestKey) {
    setDraft(createDraft(requestKey, initialGameId, games));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit().catch((caught: unknown) => {
      setPending(false);
      setDraft((current) => ({
        ...current,
        feedback: {
          severity: 'error',
          text: errorText(caught, 'Could not create that room'),
        },
      }));
    });
  }

  async function submit() {
    const game = games.find((item) => item.id === draft.gameId);
    const result = createRoom({
      name: draft.name,
      gameId: draft.gameId,
      seatCount: draft.seatCount,
      listed: draft.listed,
      permanent: draft.permanent,
      gameIds: games.map((item) => item.id),
      minPlayers: game?.minPlayers ?? 2,
      maxPlayers: game?.maxPlayers ?? 6,
    });

    if (result.status === 'invalid') {
      setDraft((current) => ({
        ...current,
        feedback: { severity: 'error', text: result.message },
      }));
      return;
    }

    if (!game?.playable) {
      const gameTitle =
        games.find((item) => item.id === result.command.gameId)?.title ??
        'that game';

      setDraft((current) => ({
        ...current,
        feedback: {
          severity: 'success',
          text: `Ready. Opening ${result.command.name} for ${gameTitle} comes next.`,
        },
      }));
      return;
    }

    setPending(true);

    try {
      const created = await createRoomMutation({
        variables: {
          name: result.command.name,
          gameId: result.command.gameId,
          seatCount: result.command.seatCount,
          listed: result.command.listed,
          permanent: result.command.permanent,
        },
      });
      const code = created.data?.createRoom.code;

      if (!code) {
        setDraft((current) => ({
          ...current,
          feedback: {
            severity: 'error',
            text: 'Could not create that room',
          },
        }));
        return;
      }

      onCreated(code);
    } catch (caught: unknown) {
      setDraft((current) => ({
        ...current,
        feedback: {
          severity: 'error',
          text: errorText(caught, 'Could not create that room'),
        },
      }));
    } finally {
      setPending(false);
    }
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
        >Create a room</DialogTitle>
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
            label="Game"
            name="gameId"
            value={draft.gameId}
            onChange={(event) => {
              const gameId = event.target.value;
              const next = games.find((item) => item.id === gameId);
              setDraft((current) => ({
                ...current,
                gameId,
                seatCount:
                  next &&
                  current.seatCount >= next.minPlayers &&
                  current.seatCount <= next.maxPlayers
                    ? current.seatCount
                    : (next?.maxPlayers ?? current.seatCount),
                feedback: null,
              }));
            }}
            disabled={games.length === 0}
            fullWidth
          >
            {games.map((game) => (
              <MenuItem key={game.id} value={game.id}>
                <Box
                  sx={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 1,
                  }}
                >
                  {game.title}
                  {game.beta ? <BetaLabel /> : null}
                </Box>
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Seats"
            name="seatCount"
            value={draft.seatCount}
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
            {seatChoices(1, seatLimits(draft.gameId, games)).map((count) => (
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
          <Box>
            <FormControlLabel
              control={
                <Switch
                  checked={draft.permanent}
                  onChange={(event) => {
                    const permanent = event.target.checked;
                    setDraft((current) => ({
                      ...current,
                      permanent,
                      feedback: null,
                    }));
                  }}
                />
              }
              label="Save this table"
            />
            <Typography variant="body2" color="text.secondary">
              Keep the same code. Next time, open it and wait for friends to
              join.
            </Typography>
          </Box>
          {draft.feedback ? (
            <Alert severity={draft.feedback.severity}>{draft.feedback.text}</Alert>
          ) : null}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={games.length === 0 || pending}
          >
            Create room
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

function seatLimits(
  gameId: string,
  games: readonly CreateRoomGameOption[],
): { min: number; max: number } {
  const game = games.find((item) => item.id === gameId);

  return {
    min: game?.minPlayers ?? 2,
    max: game?.maxPlayers ?? 6,
  };
}

function openingSeats(
  gameId: string,
  games: readonly CreateRoomGameOption[],
): number {
  return seatLimits(gameId, games).max;
}

function createDraft(
  requestKey: string,
  initialGameId: string | null,
  games: readonly CreateRoomGameOption[],
): Draft {
  return {
    requestKey,
    name: '',
    gameId: resolveGameId(
      requestKey === 'closed' ? null : initialGameId,
      games.map((game) => game.id),
    ),
    seatCount: openingSeats(
      resolveGameId(
        requestKey === 'closed' ? null : initialGameId,
        games.map((game) => game.id),
      ),
      games,
    ),
    listed: true,
    permanent: false,
    feedback: null,
  };
}
