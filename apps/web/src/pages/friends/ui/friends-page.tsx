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
import { Link as RouterLink } from 'react-router';
import { useAccount } from '@entities/account';
import {
  friendsPollMs,
  onlineColor,
  PresenceDot,
  presenceLabel,
} from '@entities/friend';
import {
  AcceptFriendDocument,
  DeclineFriendDocument,
  errorText,
  FriendsDocument,
  RequestFriendByNicknameDocument,
  RequestFriendDocument,
} from '@shared/api';
import { notify, notifyError, RowSurface, SectionPanel } from '@shared/ui';

export function FriendsPage() {
  const account = useAccount();
  const signedIn = account.status === 'ready' && account.account !== null;
  const board = useQuery(FriendsDocument, {
    skip: !signedIn,
    fetchPolicy: 'cache-and-network',
    pollInterval: signedIn ? friendsPollMs : 0,
  });
  const [nickname, setNickname] = useState('');
  const [requestByNickname, request] = useMutation(
    RequestFriendByNicknameDocument,
  );
  const [acceptFriend] = useMutation(AcceptFriendDocument);
  const [declineFriend] = useMutation(DeclineFriendDocument);
  const [busyId, setBusyId] = useState<string | null>(null);

  const friends = board.data?.friends;

  function sendRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = nickname.trim();

    if (name.length === 0) {
      return;
    }

    requestByNickname({
      variables: { nickname: name },
      refetchQueries: [FriendsDocument],
    })
      .then(() => {
        setNickname('');
        notify(`Asked ${name} to be friends.`);
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not send that request'));
      });
  }

  function respond(userId: string, accept: boolean) {
    setBusyId(userId);
    const run = accept ? acceptFriend : declineFriend;
    run({ variables: { userId }, refetchQueries: [FriendsDocument] })
      .then(() => {
        notify(accept ? 'You’re friends now.' : 'Request declined.');
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not update that request'));
      })
      .finally(() => {
        setBusyId(null);
      });
  }

  return (
    <Stack spacing={{ xs: 3, md: 4 }}>
      <Box component="section">
        <Typography variant="overline" sx={{ color: 'primary.main' }}>
          Friends
        </Typography>
        <Typography
          component="h2"
          sx={{
            mt: 1,
            maxWidth: 720,
            fontWeight: 650,
            fontSize: 'clamp(2.4rem, 5vw, 3.5rem)',
            lineHeight: 1.05,
            letterSpacing: '-0.04em',
          }}
        >
          People you play with
        </Typography>
        <Typography
          color="text.secondary"
          sx={{ maxWidth: 520, mt: 2, fontSize: '1.05rem' }}
        >
          Friend requests, your list, and players from recent games.
        </Typography>
      </Box>
      {account.status === 'loading' ? (
        <CircularProgress size={22} aria-label="Loading account" />
      ) : null}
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
          Sign in to see friends and requests.
        </Alert>
      ) : null}
      {signedIn && board.error ? (
        <Alert severity="error">
          {errorText(board.error, 'Could not load friends')}
        </Alert>
      ) : null}
      {signedIn && board.loading && !friends ? (
        <CircularProgress size={22} aria-label="Loading friends" />
      ) : null}
      {friends ? (
        <>
          <SectionPanel
            heading="section"
            title="Add by nickname"
            description="Ask someone who already has an account."
          >
            <Box
              component="form"
              onSubmit={sendRequest}
              sx={{
                display: 'flex',
                flexDirection: { xs: 'column', sm: 'row' },
                gap: 1.5,
                alignItems: { sm: 'flex-start' },
              }}
            >
              <TextField
                label="Nickname"
                name="nickname"
                value={nickname}
                onChange={(event) => {
                  setNickname(event.target.value);
                }}
                fullWidth
              />
              <Button
                type="submit"
                variant="contained"
                disabled={request.loading || nickname.trim().length === 0}
                sx={{ minHeight: 56, flexShrink: 0 }}
              >
                Send request
              </Button>
            </Box>
          </SectionPanel>
          <SectionPanel heading="section" title="Requests">
            {friends.incoming.length === 0 ? (
              <Typography color="text.secondary">
                No one is waiting on you.
              </Typography>
            ) : (
              <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {friends.incoming.map((requestItem) => (
                  <RowSurface key={requestItem.person.id}>
                    <PersonName
                      name={requestItem.person.nickname}
                      online={requestItem.person.online}
                    />
                    <Stack direction="row" spacing={1}>
                      <Button
                        size="small"
                        variant="contained"
                        disabled={busyId === requestItem.person.id}
                        onClick={() => {
                          respond(requestItem.person.id, true);
                        }}
                      >
                        Accept
                      </Button>
                      <Button
                        size="small"
                        disabled={busyId === requestItem.person.id}
                        onClick={() => {
                          respond(requestItem.person.id, false);
                        }}
                      >
                        Decline
                      </Button>
                    </Stack>
                  </RowSurface>
                ))}
              </Stack>
            )}
          </SectionPanel>
          <SectionPanel heading="section" title="Friend list">
            {friends.friends.length === 0 ? (
              <Typography color="text.secondary">
                No friends yet. Add someone from a table, or by nickname.
              </Typography>
            ) : (
              <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {friends.friends.map((person) => (
                  <RowSurface key={person.id}>
                    <PersonName name={person.nickname} online={person.online} />
                  </RowSurface>
                ))}
              </Stack>
            )}
            {friends.outgoing.length === 0 ? null : (
              <Typography color="text.secondary" sx={{ mt: 2 }}>
                Waiting on{' '}
                {friends.outgoing.map((person) => person.nickname).join(', ')}.
              </Typography>
            )}
          </SectionPanel>
          <SectionPanel
            heading="section"
            title="Recently played"
            description="People from games you’ve started together."
          >
            {friends.recent.length === 0 ? (
              <Typography color="text.secondary">
                Finish a game and they’ll show up here.
              </Typography>
            ) : (
              <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
                {friends.recent.map((player) => {
                  const friend = friends.friends.some(
                    (person) => person.id === player.person.id,
                  );
                  const asked = friends.outgoing.some(
                    (person) => person.id === player.person.id,
                  );

                  return (
                    <RowSurface key={player.person.id}>
                      <PersonName
                        name={player.person.nickname}
                        online={player.person.online}
                        detail={playedLabel(player.playedAt)}
                      />
                      {friend ? (
                        <Typography variant="body2" color="text.secondary">
                          Friends
                        </Typography>
                      ) : asked ? (
                        <Typography variant="body2" color="text.secondary">
                          Requested
                        </Typography>
                      ) : (
                        <RecentRequest userId={player.person.id} />
                      )}
                    </RowSurface>
                  );
                })}
              </Stack>
            )}
          </SectionPanel>
        </>
      ) : null}
    </Stack>
  );
}

function PersonName({
  name,
  online,
  detail,
}: {
  name: string;
  online: boolean;
  detail?: string;
}) {
  return (
    <Stack
      direction="row"
      spacing={1.25}
      sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}
    >
      <PresenceDot online={online} />
      <Stack spacing={0.25} sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 700 }}>{name}</Typography>
        <Typography
          variant="body2"
          sx={{ color: online ? onlineColor : 'text.secondary' }}
        >
          {presenceLabel(online)}
        </Typography>
        {detail ? (
          <Typography variant="body2" color="text.secondary">
            {detail}
          </Typography>
        ) : null}
      </Stack>
    </Stack>
  );
}

function RecentRequest({ userId }: { userId: string }) {
  const [requestFriend, request] = useMutation(RequestFriendDocument);

  return (
    <Button
      size="small"
      variant="outlined"
      disabled={request.loading}
      onClick={() => {
        requestFriend({
          variables: { userId },
          refetchQueries: [FriendsDocument],
        })
          .then(() => {
            notify('Friend request sent.');
          })
          .catch((caught: unknown) => {
            notifyError(errorText(caught, 'Could not send that request'));
          });
      }}
    >
      Add friend
    </Button>
  );
}

function playedLabel(playedAt: string): string {
  const played = new Date(playedAt);

  if (Number.isNaN(played.getTime())) {
    return 'Played recently';
  }

  return `Played ${played.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })}`;
}
