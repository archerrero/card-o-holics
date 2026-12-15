import { useMutation, useQuery } from '@apollo/client/react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import { useEffect, useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router';
import { useAccount } from '@entities/account';
import { gameCatalog, GameEyebrow } from '@entities/game';
import { BluffTablePanel } from '@features/play-bluff';
import { BooksTablePanel } from '@features/play-books';
import { HeartsTablePanel } from '@features/play-hearts';
import { PresidentTablePanel } from '@features/play-president';
import { SpadesTablePanel } from '@features/play-spades';
import {
  errorText,
  JoinRoomDocument,
  OpenSavedRoomDocument,
  RoomDocument,
} from '@shared/api';
import { SectionPanel } from '@shared/ui';
import { GamesCatalog } from './games-catalog.tsx';
import { WaitingRoom, type LiveRoom } from './waiting-room.tsx';

export function GamePage() {
  const { code } = useParams();

  return (
    <Box
      sx={{
        display: 'flex',
        flex: 1,
        flexDirection: 'column',
        width: '100%',
        minWidth: 0,
        minHeight: 0,
      }}
    >
      {code ? <RoomPage code={code.toUpperCase()} /> : <GamesCatalog />}
    </Box>
  );
}

function RoomPage({ code }: { code: string }) {
  const account = useAccount();
  const [params, setParams] = useSearchParams();
  const signedIn = account.status === 'ready' && account.account !== null;
  const roomQuery = useQuery(RoomDocument, {
    variables: { code },
    skip: !signedIn,
    pollInterval: 2000,
  });
  const room = roomQuery.data?.room ?? null;
  const [returned, setReturned] = useState(false);
  const [watched, setWatched] = useState<{ code: string; seen: boolean }>({
    code,
    seen: false,
  });
  const [dismissed, setDismissed] = useState<{
    code: string;
    id: string;
  } | null>(null);

  useEffect(() => {
    if (room?.status !== 'between-hands' || params.get('room') !== '1') {
      return;
    }

    const next = new URLSearchParams(params);
    next.delete('room');
    setParams(next, { replace: true });
  }, [params, room?.status, setParams]);

  if (watched.code !== code) {
    setWatched({ code, seen: room?.status === 'playing' });
  } else if (room?.status === 'playing' && !watched.seen) {
    setWatched({ code, seen: true });
  }

  if (dismissed && dismissed.code !== code) {
    setDismissed(null);
  } else if (room?.status === 'playing' && dismissed?.code === code) {
    setDismissed(null);
  }

  if (returned && room && room.status !== 'playing') {
    setReturned(false);
  }

  const sawPlaying = watched.code === code && watched.seen;
  const dismissedId = dismissed?.code === code ? dismissed.id : null;
  const winnerName = room?.players.find(
    (player) => player.userId === room.lastWinnerId,
  )?.nickname;
  const cheers =
    room &&
    sawPlaying &&
    room.status === 'between-hands' &&
    room.lastWinnerId &&
    winnerName &&
    dismissedId !== room.lastWinnerId
      ? { id: room.lastWinnerId, name: winnerName }
      : null;

  if (
    account.status === 'loading' ||
    (signedIn && roomQuery.loading && !roomQuery.data)
  ) {
    return (
      <SectionPanel title="Table" fill>
        <CircularProgress size={28} />
      </SectionPanel>
    );
  }

  if (account.status === 'error') {
    return (
      <SectionPanel title="Table" fill>
        <Alert severity="error">{account.message}</Alert>
      </SectionPanel>
    );
  }

  if (!signedIn || account.status !== 'ready' || !account.account) {
    return (
      <SectionPanel
        title="Sign in to sit down"
        description="Your seat uses your account."
        fill
      >
        <Button component={RouterLink} to="/account" variant="contained">
          Account
        </Button>
      </SectionPanel>
    );
  }

  if (roomQuery.error && !room) {
    return (
      <SectionPanel title="Table" fill>
        <Alert severity="error">
          {errorText(roomQuery.error, 'Could not open that room')}
        </Alert>
      </SectionPanel>
    );
  }

  if (!room) {
    return (
      <SectionPanel title="No room" fill>
        <Typography color="text.secondary">No room uses that code.</Typography>
      </SectionPanel>
    );
  }

  const userId = account.account.id;
  const seated = room.players.some((player) => player.userId === userId);
  const game = gameCatalog.find((item) => item.id === room.gameId);

  function refresh() {
    roomQuery.refetch().catch(() => {
      return undefined;
    });
  }

  function showTable() {
    const next = new URLSearchParams(params);
    next.delete('room');
    setParams(next, { replace: true });
  }

  function finishHand() {
    setReturned(true);
    showTable();
    refresh();
  }

  if (!seated) {
    return (
      <SectionPanel
        eyebrow={<GameEyebrow game={game} />}
        title={room.name}
        description={
          room.status === 'playing' ? playingHint(room.gameId) : game?.blurb
        }
        fill
      >
        <JoinSeat room={room} userId={userId} onJoined={refresh} />
      </SectionPanel>
    );
  }

  if (returned || room.status !== 'playing' || params.get('room') === '1') {
    return (
      <>
        <WaitingRoom
          room={room}
          userId={userId}
          onChanged={() => roomQuery.refetch()}
          onTable={
            room.status === 'playing' && !returned ? showTable : undefined
          }
        />
        <HandWonDialog
          winner={cheers}
          you={cheers?.id === userId}
          onClose={() => {
            if (cheers) {
              setDismissed({ code, id: cheers.id });
            }
          }}
        />
      </>
    );
  }

  return (
    <SectionPanel
      eyebrow={<GameEyebrow game={game} />}
      title={room.name}
      description={playingHint(room.gameId)}
      action={
        <Button
          variant="outlined"
          onClick={() => {
            setParams({ room: '1' });
          }}
          sx={{ minHeight: 36 }}
        >
          Room
        </Button>
      }
      fill
      fit
    >
      <LiveTable room={room} onFinished={finishHand} />
    </SectionPanel>
  );
}

function LiveTable({
  room,
  onFinished,
}: {
  room: LiveRoom;
  onFinished: () => void;
}) {
  const onlineUserIds = room.players
    .filter((player) => player.online)
    .map((player) => player.userId);

  if (room.gameId === 'books') {
    return (
      <BooksTablePanel
        code={room.code}
        onlineUserIds={onlineUserIds}
        onFinished={onFinished}
      />
    );
  }

  if (room.gameId === 'hearts') {
    return <HeartsTablePanel code={room.code} onFinished={onFinished} />;
  }

  if (room.gameId === 'spades') {
    return <SpadesTablePanel code={room.code} onFinished={onFinished} />;
  }

  if (room.gameId === 'president') {
    return <PresidentTablePanel code={room.code} onFinished={onFinished} />;
  }

  return (
    <BluffTablePanel
      code={room.code}
      onlineUserIds={onlineUserIds}
      onFinished={onFinished}
    />
  );
}

function HandWonDialog({
  winner,
  you,
  onClose,
}: {
  winner: { id: string; name: string } | null;
  you: boolean;
  onClose: () => void;
}) {
  return (
    <Dialog open={winner !== null} onClose={onClose} fullWidth maxWidth="xs">
      {winner ? (
        <>
          <DialogTitle
            sx={{ pt: 3, px: 3, fontSize: '2rem', lineHeight: 1.1 }}
          >
            Congratulations
          </DialogTitle>
          <DialogContent>
            <Typography>
              {you ? 'You won.' : `${winner.name} won.`}
            </Typography>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button variant="contained" onClick={onClose} sx={{ minHeight: 44 }}>
              Continue
            </Button>
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}

function playingHint(gameId: string): string {
  if (gameId === 'hearts') {
    return 'Lowest score under 100 wins.';
  }

  if (gameId === 'spades') {
    return 'First partnership to 500 wins.';
  }

  if (gameId === 'president') {
    return 'First to shed every card wins.';
  }

  if (gameId === 'books') {
    return 'Most books wins.';
  }

  return 'Only you can see your cards.';
}

function JoinSeat({
  room,
  userId,
  onJoined,
}: {
  room: LiveRoom;
  userId: string;
  onJoined: () => void;
}) {
  const [joinRoom, join] = useMutation(JoinRoomDocument);
  const [openSavedRoom, opening] = useMutation(OpenSavedRoomDocument);
  const [error, setError] = useState<string | null>(null);
  const host = room.hostId === userId;
  const full = room.players.length >= room.seatCount;
  const closed = room.status === 'closed';

  if (closed && !host) {
    return (
      <Typography color="text.secondary">
        The host has not opened this table.
      </Typography>
    );
  }

  if (full && !closed) {
    return (
      <Typography color="text.secondary">This table is full.</Typography>
    );
  }

  function sit() {
    setError(null);
    joinRoom({ variables: { code: room.code } })
      .then(() => {
        onJoined();
      })
      .catch((caught: unknown) => {
        setError(errorText(caught, 'Could not join that room'));
      });
  }

  function openTable() {
    setError(null);
    openSavedRoom({ variables: { id: room.id } })
      .then(() => {
        onJoined();
      })
      .catch((caught: unknown) => {
        setError(errorText(caught, 'Could not open that table'));
      });
  }

  const nextHand = room.status === 'playing';

  return (
    <Stack spacing={1.5}>
      <Typography color="text.secondary">
        {closed
          ? 'This table is saved. Open it and wait for your friends.'
          : nextHand
            ? "This hand has started. You'll play the next one."
            : 'You have the code. Take a seat.'}
      </Typography>
      {error ? <Alert severity="error">{error}</Alert> : null}
      <Button
        variant="contained"
        disabled={join.loading || opening.loading}
        onClick={closed ? openTable : sit}
        sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' }, minHeight: 44 }}
      >
        {closed ? 'Open table' : 'Sit down'}
      </Button>
    </Stack>
  );
}
