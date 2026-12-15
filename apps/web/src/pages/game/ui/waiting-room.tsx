import { useMutation, useQuery } from '@apollo/client/react';
import {
  Alert,
  Box,
  Button,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router';
import { useAccount } from '@entities/account';
import { gameCatalog, GameEyebrow, gameTitle, playersFor } from '@entities/game';
import {
  AddFriendButton,
  friendsPollMs,
  onlineColor,
  PresenceDot,
  presenceLabel,
} from '@entities/friend';
import { RemoveBotButton, SeatBot } from '@features/manage-bots';
import { RoomSettingsDialog } from '@features/room-settings';
import type { RoomQuery } from '@shared/api';
import {
  AddFriendToRoomDocument,
  errorText,
  FriendsDocument,
  LeaveRoomDocument,
  RandomizeLeaderDocument,
  StartRoomDocument,
} from '@shared/api';
import { notify, notifyError, seatSurfaceSx, SectionPanel } from '@shared/ui';

export type LiveRoom = NonNullable<RoomQuery['room']>;

type WaitingRoomProps = {
  room: LiveRoom;
  userId: string;
  onChanged: () => Promise<unknown>;
  onTable?: () => void;
};

type LeaderDraft = {
  source: string;
  leaderId: string;
};

type DealDraft = {
  source: string;
  cardsEach: number;
};

export function WaitingRoom({
  room,
  userId,
  onChanged,
  onTable,
}: WaitingRoomProps) {
  const navigate = useNavigate();
  const source = `${room.status}:${room.leaderId ?? ''}:${room.players.map((player) => player.userId).join()}`;
  const [draft, setDraft] = useState<LeaderDraft>(() => ({
    source,
    leaderId: room.leaderId ?? '',
  }));
  const dealSource = `${room.code}:${room.cardsEach}`;
  const [deal, setDeal] = useState<DealDraft>(() => ({
    source: dealSource,
    cardsEach: room.cardsEach,
  }));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [randomizeLeader] = useMutation(RandomizeLeaderDocument);
  const [startRoom] = useMutation(StartRoomDocument);
  const [leaveRoom] = useMutation(LeaveRoomDocument);
  const account = useAccount();
  const admin = account.status === 'ready' && account.account?.admin === true;
  const host = room.hostId === userId;
  const ordered = leaderOptions(room);
  const seats = playersFor(room.gameId);
  const game = gameCatalog.find((item) => item.id === room.gameId);
  const playing = room.status === 'playing';
  const showBots =
    admin && (room.gameId === 'bluff' || room.gameId === 'books');
  const seatedEnough =
    room.players.length >= seats.min && room.players.length <= seats.max;

  if (draft.source !== source) {
    setDraft({ source, leaderId: room.leaderId ?? '' });
  }

  if (deal.source !== dealSource) {
    setDeal({ source: dealSource, cardsEach: room.cardsEach });
  }

  const winner = room.lastWinnerId
    ? room.players.find((player) => player.userId === room.lastWinnerId)
    : undefined;

  function run(work: () => Promise<void>) {
    setBusy(true);
    setError(null);
    work()
      .catch((caught: unknown) => {
        setError(errorText(caught, 'Could not update the room'));
      })
      .finally(() => {
        setBusy(false);
      });
  }

  const leaderValue = ordered.some((player) => player.userId === draft.leaderId)
    ? draft.leaderId
    : '';

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gap: 2,
          alignItems: 'stretch',
          width: '100%',
          minWidth: 0,
          gridTemplateColumns: {
            xs: '1fr',
            md: 'minmax(0, 1.7fr) minmax(260px, 1fr)',
          },
        }}
      >
        <Box sx={{ gridColumn: { md: '1 / -1' }, minWidth: 0 }}>
          <SectionPanel
            heading="section"
            eyebrow={<GameEyebrow game={game} />}
            title={room.name}
            description={
              playing
                ? 'This hand is at the table.'
                : (game?.blurb ?? 'Share the code and take your seats.')
            }
            action={
              playing && onTable ? (
                <Button
                  variant="contained"
                  onClick={onTable}
                  sx={{ minHeight: 36 }}
                >
                  Table
                </Button>
              ) : undefined
            }
          >
            <Stack spacing={2}>
              <Typography
                sx={{
                  fontWeight: 700,
                  letterSpacing: '0.18em',
                  fontSize: { xs: '1.25rem', sm: '1.4rem' },
                }}
              >
                {room.code}
              </Typography>
              {winner ? (
                <Typography color="text.secondary">
                  {winner.nickname} won the last hand and is selected to lead.
                </Typography>
              ) : null}
              {error ? <Alert severity="error">{error}</Alert> : null}
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
                {host && !playing ? (
                  <Button
                    variant="outlined"
                    disabled={busy}
                    onClick={() => {
                      setSettingsOpen(true);
                    }}
                    sx={{ minHeight: 44 }}
                  >
                    Room settings
                  </Button>
                ) : null}
                <Button
                  disabled={busy}
                  onClick={() => {
                    run(async () => {
                      await leaveRoom({ variables: { code: room.code } });
                      navigate('/');
                    });
                  }}
                  sx={{ minHeight: 44 }}
                >
                  Leave room
                </Button>
              </Stack>
            </Stack>
          </SectionPanel>
        </Box>
        <Box sx={{ gridColumn: playing ? { md: '1 / -1' } : undefined, minWidth: 0 }}>
          <SectionPanel
            heading="section"
            title="Players"
            description={`${room.players.length} of ${room.seatCount} seats taken.`}
          >
            <Box
              component="ul"
              sx={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 1,
                m: 0,
                p: 0,
                listStyle: 'none',
              }}
            >
              {room.players.map((player) => (
                <Stack
                  key={player.userId}
                  component="li"
                  spacing={1}
                  sx={{
                    ...seatSurfaceSx,
                    position: 'relative',
                    flex: { xs: '1 1 100%', sm: '1 1 180px' },
                    m: 0,
                    px: 1.5,
                    py: 1.25,
                    pr: player.bot && admin && !playing ? 5 : 1.5,
                  }}
                >
                  {player.bot && admin && !playing ? (
                    <RemoveBotButton
                      userId={player.userId}
                      nickname={player.nickname}
                      onRemoved={onChanged}
                    />
                  ) : null}
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <PresenceDot online={player.online} />
                    <Typography>
                      {player.nickname}
                      {player.userId === room.hostId ? ' · host' : ''}
                      {player.userId === room.lastWinnerId ? ' · last winner' : ''}
                    </Typography>
                  </Stack>
                  <Typography
                    variant="body2"
                    sx={{ color: player.online ? onlineColor : 'text.secondary' }}
                  >
                    {presenceLabel(player.online)}
                  </Typography>
                  <AddFriendButton userId={player.userId} viewerId={userId} />
                </Stack>
              ))}
            </Box>
          </SectionPanel>
        </Box>
        {playing ? null : (
          <Box sx={{ minWidth: 0 }}>
            <SectionPanel
              heading="section"
              title="Start the hand"
              description={
                room.gameId === 'books'
                  ? 'The host picks who leads and how many cards each player is dealt.'
                  : 'The host picks who leads.'
              }
            >
              {host ? (
                <Stack spacing={1.5}>
                  <TextField
                    select
                    label="Who leads"
                    value={leaderValue}
                    onChange={(event) => {
                      const leaderId = event.target.value;
                      setDraft((current) => ({ ...current, leaderId }));
                    }}
                    disabled={busy || room.players.length < 2}
                    fullWidth
                  >
                    {ordered.map((player) => (
                      <MenuItem key={player.userId} value={player.userId}>
                        {player.nickname}
                      </MenuItem>
                    ))}
                  </TextField>
                  {room.gameId === 'books' ? (
                    <TextField
                      select
                      label="Cards each"
                      value={deal.cardsEach}
                      onChange={(event) => {
                        const cardsEach = Number(event.target.value);
                        setDeal((current) => ({ ...current, cardsEach }));
                      }}
                      disabled={busy}
                      fullWidth
                    >
                      {[1, 2, 3, 4, 5, 6, 7].map((count) => (
                        <MenuItem key={count} value={count}>
                          {count}
                        </MenuItem>
                      ))}
                    </TextField>
                  ) : null}
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
                    <Button
                      variant="outlined"
                      disabled={busy || room.players.length < 2}
                      sx={{ minHeight: 44, flex: { sm: 1 } }}
                      onClick={() => {
                        run(async () => {
                          const result = await randomizeLeader({
                            variables: { code: room.code },
                          });
                          const leaderId = result.data?.randomizeLeader.leaderId;

                          if (leaderId) {
                            setDraft((current) => ({ ...current, leaderId }));
                          }

                          await onChanged();
                        });
                      }}
                    >
                      Randomize
                    </Button>
                    <Button
                      variant="contained"
                      disabled={busy || !seatedEnough || leaderValue.length === 0}
                      sx={{ minHeight: 44, flex: { sm: 1 } }}
                      onClick={() => {
                        run(async () => {
                          await startRoom({
                            variables: {
                              code: room.code,
                              leaderId: draft.leaderId,
                              cardsEach:
                                room.gameId === 'books' ? deal.cardsEach : null,
                            },
                          });
                          onTable?.();
                          await onChanged();
                        });
                      }}
                    >
                      Start
                    </Button>
                  </Stack>
                  {room.players.length < seats.min ? (
                    <Typography color="text.secondary">
                      {gameTitle(room.gameId)} needs {seats.min} players.
                    </Typography>
                  ) : null}
                </Stack>
              ) : (
                <Stack spacing={0.5}>
                  <Typography color="text.secondary">
                    Waiting for the host to start.
                  </Typography>
                  {room.gameId === 'books' ? (
                    <Typography color="text.secondary">
                      Each player is dealt {room.cardsEach} cards.
                    </Typography>
                  ) : null}
                </Stack>
              )}
            </SectionPanel>
          </Box>
        )}
        <Box
          sx={{
            gridColumn: showBots ? undefined : { md: '1 / -1' },
            minWidth: 0,
          }}
        >
          <SectionPanel
            heading="section"
            title="Friends"
            description="Seat someone who is not already here."
          >
            <InviteFriend room={room} onChanged={onChanged} />
          </SectionPanel>
        </Box>
        {showBots ? (
          <Box sx={{ minWidth: 0 }}>
            <SectionPanel
              heading="section"
              title="AI players"
              description="Only admins see this. Bluff and Books tables."
            >
              <SeatBot
                code={room.code}
                seatedIds={room.players.map((player) => player.userId)}
                onChanged={onChanged}
              />
            </SectionPanel>
          </Box>
        ) : null}
      </Box>
      <RoomSettingsDialog
        open={settingsOpen}
        room={{
          code: room.code,
          name: room.name,
          seatCount: room.seatCount,
          listed: room.listed,
          playerCount: room.players.length,
          minPlayers: seats.min,
          maxPlayers: seats.max,
        }}
        onClose={() => {
          setSettingsOpen(false);
        }}
        onSaved={() => {
          setSettingsOpen(false);
          onChanged().catch(() => {
            setError('Could not refresh the room');
          });
        }}
      />
    </>
  );
}

function InviteFriend({
  room,
  onChanged,
}: {
  room: LiveRoom;
  onChanged: () => Promise<unknown>;
}) {
  const board = useQuery(FriendsDocument, {
    fetchPolicy: 'cache-and-network',
    pollInterval: friendsPollMs,
  });
  const [addFriendToRoom, adding] = useMutation(AddFriendToRoomDocument);
  const [friendId, setFriendId] = useState('');
  const seated = new Set(room.players.map((player) => player.userId));
  const available = (board.data?.friends.friends ?? [])
    .filter((person) => !seated.has(person.id))
    .sort(
      (left, right) =>
        Number(right.online) - Number(left.online) ||
        left.nickname.localeCompare(right.nickname),
    );
  const selected = available.some((person) => person.id === friendId)
    ? friendId
    : '';

  function addFriend() {
    const person = available.find((item) => item.id === selected);

    if (!person) {
      return;
    }

    addFriendToRoom({ variables: { code: room.code, userId: person.id } })
      .then(() => {
        notify(`${person.nickname} is in the room.`);
        setFriendId('');
        return onChanged();
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not add that friend'));
      });
  }

  return (
    <Stack spacing={1.25} sx={{ width: '100%' }}>
      {available.length === 0 ? (
        <Typography color="text.secondary">
          Friends who are not already seated show up here.{' '}
          <Button component={RouterLink} to="/friends" size="small">
            Friends
          </Button>
        </Typography>
      ) : (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            select
            label="Friend"
            value={selected}
            onChange={(event) => {
              setFriendId(event.target.value);
            }}
            fullWidth
          >
            {available.map((person) => (
              <MenuItem key={person.id} value={person.id}>
                {person.nickname} · {presenceLabel(person.online)}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="contained"
            disabled={adding.loading || selected.length === 0}
            onClick={addFriend}
            sx={{ minHeight: 56, flexShrink: 0 }}
          >
            Add
          </Button>
        </Stack>
      )}
    </Stack>
  );
}

function leaderOptions(room: LiveRoom): LiveRoom['players'] {
  const players = [...room.players].sort((left, right) => left.seat - right.seat);
  const winner = players.find((player) => player.userId === room.lastWinnerId);

  if (!winner) {
    return players;
  }

  return [
    winner,
    ...players.filter((player) => player.userId !== winner.userId),
  ];
}
