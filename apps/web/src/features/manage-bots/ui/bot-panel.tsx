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
import { BotsDocument, CreateBotDocument, errorText } from '@shared/api';
import { notify, notifyError, RowSurface, SectionPanel } from '@shared/ui';
import { RemoveBotButton } from './remove-bot-button.tsx';

export function BotPanel() {
  const board = useQuery(BotsDocument);
  const [nickname, setNickname] = useState('');
  const [url, setUrl] = useState('');
  const [createBot, mutation] = useMutation(CreateBotDocument);
  const bots = board.data?.bots;

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = nickname.trim();
    const address = url.trim();

    if (name.length === 0 || address.length === 0) {
      return;
    }

    createBot({
      variables: { nickname: name, url: address },
      refetchQueries: [BotsDocument],
    })
      .then(() => {
        setNickname('');
        setUrl('');
        notify(`${name} can sit at a Bluff or Books table.`);
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not add that AI player'));
      });
  }

  return (
    <SectionPanel
      heading="section"
      title="AI players"
      description="A nickname and a private address. Bluff and Books can seat them, and other players see the nickname."
    >
      <Box
        component="form"
        onSubmit={create}
        sx={{
          display: 'grid',
          gap: 1.5,
          gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 0.7fr) minmax(0, 1.3fr) auto' },
          alignItems: { sm: 'flex-start' },
          mb: 2.5,
        }}
      >
        <TextField
          label="Nickname"
          name="botNickname"
          value={nickname}
          onChange={(event) => {
            setNickname(event.target.value);
          }}
          fullWidth
        />
        <TextField
          label="Address"
          name="botUrl"
          value={url}
          onChange={(event) => {
            setUrl(event.target.value);
          }}
          placeholder="https://"
          fullWidth
        />
        <Button
          type="submit"
          variant="contained"
          disabled={
            mutation.loading ||
            nickname.trim().length === 0 ||
            url.trim().length === 0
          }
          sx={{ minHeight: 56, flexShrink: 0 }}
        >
          Add AI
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
          {errorText(board.error, 'Could not load AI players')}
        </Alert>
      ) : null}
      {board.loading && !bots ? (
        <CircularProgress size={22} aria-label="Loading AI players" />
      ) : null}
      {bots && bots.length === 0 ? (
        <Typography color="text.secondary">No AI players yet.</Typography>
      ) : null}
      {bots && bots.length > 0 ? (
        <Stack component="ul" spacing={1.25} sx={{ listStyle: 'none', m: 0, p: 0 }}>
          {bots.map((bot) => (
            <RowSurface key={bot.id}>
              <Stack spacing={0.25} sx={{ flex: 1, minWidth: 0, pr: 4 }}>
                <Typography sx={{ fontWeight: 700 }}>{bot.nickname}</Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ overflow: 'hidden', textOverflow: 'ellipsis' }}
                >
                  {bot.url}
                </Typography>
              </Stack>
              <RemoveBotButton userId={bot.id} nickname={bot.nickname} />
            </RowSurface>
          ))}
        </Stack>
      ) : null}
    </SectionPanel>
  );
}
