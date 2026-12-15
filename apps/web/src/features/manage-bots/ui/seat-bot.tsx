import { useMutation, useQuery } from '@apollo/client/react';
import { Button, MenuItem, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import {
  AddBotToRoomDocument,
  BotsDocument,
  CreateBotDocument,
  errorText,
} from '@shared/api';
import { notify, notifyError } from '@shared/ui';

type SeatBotProps = {
  code: string;
  seatedIds: readonly string[];
  onChanged: () => Promise<unknown>;
};

export function SeatBot({ code, seatedIds, onChanged }: SeatBotProps) {
  const board = useQuery(BotsDocument, { fetchPolicy: 'cache-and-network' });
  const [addBotToRoom, adding] = useMutation(AddBotToRoomDocument);
  const [createBot, creating] = useMutation(CreateBotDocument);
  const [botId, setBotId] = useState('');
  const [nickname, setNickname] = useState('');
  const [url, setUrl] = useState('');
  const seated = new Set(seatedIds);
  const available = (board.data?.bots ?? [])
    .filter((bot) => !seated.has(bot.id))
    .sort((left, right) => left.nickname.localeCompare(right.nickname));
  const selected = available.some((bot) => bot.id === botId) ? botId : '';

  function addBot() {
    const bot = available.find((item) => item.id === selected);

    if (!bot) {
      return;
    }

    addBotToRoom({ variables: { code, userId: bot.id } })
      .then(() => {
        notify(`${bot.nickname} is in the room.`);
        setBotId('');
        return onChanged();
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not add that AI player'));
      });
  }

  function createAndSeat() {
    const name = nickname.trim();
    const address = url.trim();

    if (name.length === 0 || address.length === 0) {
      return;
    }

    createBot({
      variables: { nickname: name, url: address },
      refetchQueries: [BotsDocument],
    })
      .then((result) => {
        const id = result.data?.createBot.id;

        if (!id) {
          return null;
        }

        return addBotToRoom({ variables: { code, userId: id } }).then(() => name);
      })
      .then((name) => {
        if (!name) {
          return null;
        }

        setNickname('');
        setUrl('');
        notify(`${name} is in the room.`);
        return onChanged();
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not add that AI player'));
      });
  }

  return (
    <Stack spacing={1.25} sx={{ width: '100%' }}>
      {board.loading && !board.data ? (
        <Typography color="text.secondary">Loading AI players…</Typography>
      ) : null}
      <TextField
        label="Nickname"
        value={nickname}
        onChange={(event) => {
          setNickname(event.target.value);
        }}
        fullWidth
      />
      <TextField
        label="Address"
        value={url}
        onChange={(event) => {
          setUrl(event.target.value);
        }}
        placeholder="https://"
        fullWidth
      />
      <Button
        variant="contained"
        disabled={
          creating.loading ||
          adding.loading ||
          nickname.trim().length === 0 ||
          url.trim().length === 0
        }
        onClick={createAndSeat}
        sx={{ minHeight: 44, alignSelf: 'flex-start' }}
      >
        Add AI
      </Button>
      {available.length > 0 ? (
        <Stack spacing={1}>
          <Typography variant="body2" color="text.secondary">
            Or seat one you already added.
          </Typography>
          <TextField
            select
            label="AI player"
            value={selected}
            onChange={(event) => {
              setBotId(event.target.value);
            }}
            fullWidth
          >
            {available.map((bot) => (
              <MenuItem key={bot.id} value={bot.id}>
                {bot.nickname}
              </MenuItem>
            ))}
          </TextField>
          <Button
            variant="outlined"
            disabled={adding.loading || selected.length === 0}
            onClick={addBot}
            sx={{ minHeight: 44, alignSelf: 'flex-start' }}
          >
            Seat
          </Button>
        </Stack>
      ) : null}
    </Stack>
  );
}
