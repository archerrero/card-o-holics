import { useMutation, useQuery } from '@apollo/client/react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState, type FormEvent } from 'react';
import { useAccount } from '@entities/account';
import {
  AdminsDocument,
  errorText,
  SetAdminDocument,
} from '@shared/api';
import { notify, notifyError, RowSurface, SectionPanel } from '@shared/ui';

export function AdminPanel() {
  const account = useAccount();
  const youId =
    account.status === 'ready' ? account.account?.id : undefined;
  const board = useQuery(AdminsDocument);
  const [name, setName] = useState('');
  const [setAdmin, mutation] = useMutation(SetAdminDocument);
  const [busyId, setBusyId] = useState<string | null>(null);
  const players = board.data?.admins;

  function grant(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nickname = name.trim();

    if (nickname.length === 0) {
      return;
    }

    setAdmin({
      variables: { nickname, admin: true },
      refetchQueries: [AdminsDocument],
    })
      .then(() => {
        setName('');
        notify(`${nickname} is now an admin.`);
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not add that admin'));
      });
  }

  function remove(player: { id: string; nickname: string }) {
    setBusyId(player.id);
    setAdmin({
      variables: { nickname: player.nickname, admin: false },
      refetchQueries: [AdminsDocument],
    })
      .then(() => {
        notify(`${player.nickname} is no longer an admin.`);
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not update that admin'));
      })
      .finally(() => {
        setBusyId(null);
      });
  }

  return (
    <SectionPanel
      heading="section"
      title="Admins"
      description="Add a player by nickname or email. They can add admins too."
    >
      <Box
        component="form"
        onSubmit={grant}
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          gap: 1.5,
          alignItems: { sm: 'flex-start' },
          mb: 2.5,
        }}
      >
        <TextField
          label="Nickname or email"
          name="adminName"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
          }}
          fullWidth
        />
        <Button
          type="submit"
          variant="contained"
          disabled={mutation.loading || name.trim().length === 0}
          sx={{ minHeight: 56, flexShrink: 0 }}
        >
          Make admin
        </Button>
      </Box>
      {board.error ? (
        <Alert
          severity="error"
          action={
            <Button
              color="inherit"
              onClick={() => {
                board.refetch().catch(() => undefined);
              }}
            >
              Try again
            </Button>
          }
        >
          {errorText(board.error, 'Could not load admins')}
        </Alert>
      ) : null}
      {board.loading && !players ? (
        <CircularProgress size={22} aria-label="Loading admins" />
      ) : null}
      {players ? (
        <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {players.map((player) => {
            const note =
              player.id === youId
                ? 'You'
                : player.locked
                  ? 'Stays an admin'
                  : null;

            return (
              <RowSurface key={player.id}>
                <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0 }}>
                  <Typography sx={{ fontWeight: 700 }}>{player.nickname}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {player.email}
                  </Typography>
                </Stack>
                {note ? (
                  <Typography variant="body2" color="text.secondary">
                    {note}
                  </Typography>
                ) : (
                  <Button
                    size="small"
                    disabled={busyId === player.id}
                    onClick={() => {
                      remove(player);
                    }}
                  >
                    Remove
                  </Button>
                )}
              </RowSurface>
            );
          })}
        </Stack>
      ) : null}
    </SectionPanel>
  );
}
