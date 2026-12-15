import { useMutation, useQuery } from '@apollo/client/react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { useAccount } from '@entities/account';
import { gameCatalog, playersFor } from '@entities/game';
import { CreateRoomDialog } from '@features/create-room';
import { JoinRoomForm } from '@features/join-room';
import { RoomSettingsDialog, type RoomSettingsTarget } from '@features/room-settings';
import {
  errorText,
  JoinRoomDocument,
  OpenSavedRoomDocument,
  RoomsDocument,
  SavedRoomsDocument,
} from '@shared/api';
import { SectionPanel } from '@shared/ui';
import { toLobbyRoom, type LobbyRoom } from '../model/lobby-room.ts';
import { LobbyRoomRow } from './lobby-room-row.tsx';

export function LobbyPage() {
  const navigate = useNavigate();
  const account = useAccount();
  const signedIn = account.status === 'ready' && account.account !== null;
  const userId =
    account.status === 'ready' ? (account.account?.id ?? null) : null;
  const roomsQuery = useQuery(RoomsDocument, {
    skip: account.status === 'loading',
    pollInterval: 2500,
    fetchPolicy: 'cache-and-network',
  });
  const savedQuery = useQuery(SavedRoomsDocument, {
    skip: !signedIn,
    pollInterval: 2500,
    fetchPolicy: 'cache-and-network',
  });
  const [joinRoom] = useMutation(JoinRoomDocument);
  const [openSavedRoom] = useMutation(OpenSavedRoomDocument);
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [settingsRoom, setSettingsRoom] = useState<RoomSettingsTarget | null>(
    null,
  );
  const [joiningCode, setJoiningCode] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const rooms =
    roomsQuery.data?.rooms.map((room) => toLobbyRoom(room, userId)) ?? [];
  const saved =
    savedQuery.data?.savedRooms.map((room) => toLobbyRoom(room, userId)) ?? [];

  function openRoom(room: LobbyRoom) {
    setActionError(null);

    if (room.seated) {
      navigate(`/game/${room.code}`);
      return;
    }

    setJoiningCode(room.code);
    const opened =
      room.status === 'closed'
        ? openSavedRoom({ variables: { id: room.id } }).then((result) => {
            const code = result.data?.openSavedRoom.code;

            if (!code) {
              throw new Error('Could not open that table');
            }

            return code;
          })
        : joinRoom({ variables: { code: room.code } }).then(() => room.code);

    opened
      .then((code) => {
        navigate(`/game/${code}`);
      })
      .catch((caught: unknown) => {
        setActionError(errorText(caught, 'Could not join that room'));
      })
      .finally(() => {
        setJoiningCode(null);
      });
  }

  function openSettings(room: LobbyRoom) {
    const source =
      roomsQuery.data?.rooms.find((item) => item.id === room.id) ??
      savedQuery.data?.savedRooms.find((item) => item.id === room.id);

    if (!source) {
      return;
    }

    const limits = playersFor(source.gameId);

    setSettingsRoom({
      code: source.code,
      name: source.name,
      seatCount: source.seatCount,
      listed: source.listed,
      playerCount: source.players.length,
      minPlayers: limits.min,
      maxPlayers: limits.max,
    });
  }

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'stretch',
          gridTemplateColumns: {
            xs: '1fr',
            md: 'minmax(0, 1.7fr) minmax(260px, 1fr)',
          },
        }}
      >
        <Box sx={{ gridColumn: { md: '1 / -1' }, minWidth: 0 }}>
          <SectionPanel
            heading="section"
            title="Find a table"
            description="Open a room, join with a code, or take an open seat."
          >
            <Stack spacing={2}>
              {account.status === 'error' ? (
                <Alert severity="error">{account.message}</Alert>
              ) : null}
              {account.status === 'ready' && !account.account ? (
                <Alert
                  severity="info"
                  action={
                    <Button
                      color="inherit"
                      size="small"
                      component={RouterLink}
                      to="/account"
                    >
                      Account
                    </Button>
                  }
                >
                  Sign in to create a room or take a seat.
                </Alert>
              ) : null}
              {actionError ? <Alert severity="error">{actionError}</Alert> : null}
              <Stack spacing={1.5}>
                <Button
                  variant="contained"
                  disabled={!signedIn}
                  onClick={() => {
                    setCreateOpen(true);
                  }}
                  sx={{ alignSelf: 'flex-start', minHeight: 44, px: 2.5 }}
                >
                  Create a room
                </Button>
                <JoinRoomForm
                  code={inviteCode}
                  disabled={!signedIn}
                  onCodeChange={setInviteCode}
                  onJoined={(code) => {
                    navigate(`/game/${code}`);
                  }}
                />
              </Stack>
            </Stack>
          </SectionPanel>
        </Box>
        <Box
          sx={{
            gridColumn: signedIn ? undefined : { md: '1 / -1' },
            minWidth: 0,
          }}
        >
          <SectionPanel
            heading="section"
            title="Open rooms"
            description="Tables listed by their hosts, plus any room you’re already in."
            action={
              roomsQuery.data ? (
                <Chip
                  size="small"
                  variant="outlined"
                  label={rooms.length === 1 ? '1 room' : `${rooms.length} rooms`}
                />
              ) : undefined
            }
          >
            <RoomList
              loading={account.status === 'loading' || roomsQuery.loading}
              error={
                roomsQuery.error
                  ? errorText(roomsQuery.error, 'Could not load rooms')
                  : null
              }
              rooms={rooms}
              joiningCode={joiningCode}
              onOpen={openRoom}
              onSettings={openSettings}
            />
          </SectionPanel>
        </Box>
        {signedIn ? (
          <Box sx={{ minWidth: 0 }}>
            <SectionPanel
              heading="section"
              title="Saved tables"
              description="Yours, and tables your friends saved."
              action={
                savedQuery.data ? (
                  <Chip
                    size="small"
                    variant="outlined"
                    label={
                      saved.length === 1 ? '1 table' : `${saved.length} tables`
                    }
                  />
                ) : undefined
              }
            >
              <RoomList
                loading={savedQuery.loading}
                error={
                  savedQuery.error
                    ? errorText(savedQuery.error, 'Could not load saved tables')
                    : null
                }
                rooms={saved}
                joiningCode={joiningCode}
                empty="No saved tables yet. Turn on Save this table when you create a room."
                onOpen={openRoom}
                onSettings={openSettings}
              />
            </SectionPanel>
          </Box>
        ) : null}
      </Box>
      <CreateRoomDialog
        open={createOpen}
        games={gameCatalog.filter((game) => game.playable)}
        initialGameId="bluff"
        onClose={() => {
          setCreateOpen(false);
        }}
        onCreated={(code) => {
          setCreateOpen(false);
          navigate(`/game/${code}`);
        }}
      />
      <RoomSettingsDialog
        open={settingsRoom !== null}
        room={settingsRoom}
        onClose={() => {
          setSettingsRoom(null);
        }}
        onSaved={() => {
          setSettingsRoom(null);
          roomsQuery.refetch().catch(() => {
            setActionError('Could not refresh rooms');
          });
        }}
      />
    </>
  );
}

function RoomList({
  loading,
  error,
  rooms,
  joiningCode,
  empty = 'No rooms in the lobby yet. Create one, or join a private table with its code.',
  onOpen,
  onSettings,
}: {
  loading: boolean;
  error: string | null;
  rooms: readonly LobbyRoom[];
  joiningCode: string | null;
  empty?: string;
  onOpen: (room: LobbyRoom) => void;
  onSettings: (room: LobbyRoom) => void;
}) {
  if (loading && rooms.length === 0) {
    return <CircularProgress size={22} aria-label="Loading rooms" />;
  }

  if (error && rooms.length === 0) {
    return <Alert severity="error">{error}</Alert>;
  }

  if (rooms.length === 0) {
    return (
      <Typography color="text.secondary">{empty}</Typography>
    );
  }

  return (
    <Stack spacing={1.25}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
        {rooms.map((room) => (
          <LobbyRoomRow
            key={room.id}
            room={room}
            pending={joiningCode === room.code}
            onOpen={onOpen}
            onSettings={onSettings}
          />
        ))}
      </Stack>
    </Stack>
  );
}
