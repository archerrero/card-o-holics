import { Button, Chip, Stack, Typography } from '@mui/material';
import { BetaLabel, RowSurface } from '@shared/ui';
import { roomAction, roomStatusLabel, type LobbyRoom } from '../model/lobby-room.ts';

type LobbyRoomRowProps = {
  room: LobbyRoom;
  pending: boolean;
  onOpen: (room: LobbyRoom) => void;
  onSettings: (room: LobbyRoom) => void;
};

export function LobbyRoomRow({
  room,
  pending,
  onOpen,
  onSettings,
}: LobbyRoomRowProps) {
  const action = roomAction(room);
  const canEdit = room.isHost && room.status !== 'playing';

  return (
    <RowSurface>
      <Stack spacing={0.75} sx={{ flex: '1 1 200px', minWidth: 0 }}>
        <Typography sx={{ fontWeight: 700 }}>{room.name}</Typography>
        <Stack
          direction="row"
          spacing={0.75}
          sx={{ alignItems: 'center', flexWrap: 'wrap' }}
        >
          <Typography variant="body2" color="text.secondary">
            {room.gameTitle} · {room.hostName} hosting
          </Typography>
          {room.beta ? <BetaLabel /> : null}
        </Stack>
        <Typography
          variant="body2"
          sx={{ fontWeight: 700, letterSpacing: '0.16em' }}
        >
          {room.code}
        </Typography>
        <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
          <Chip
            size="small"
            variant="outlined"
            color="primary"
            label={`${room.playerCount} of ${room.seatCount}`}
          />
          <Chip size="small" variant="outlined" label={roomStatusLabel(room.status)} />
          {room.listed ? null : (
            <Chip size="small" variant="outlined" label="Code only" />
          )}
          {room.saved && room.status !== 'closed' ? (
            <Chip size="small" variant="outlined" label="Saved" />
          ) : null}
        </Stack>
      </Stack>
      <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
        {canEdit ? (
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              onSettings(room);
            }}
          >
            Settings
          </Button>
        ) : null}
        <Button
          variant={action.label === 'Join' ? 'contained' : 'outlined'}
          size="small"
          disabled={!action.enabled || pending}
          aria-label={`${action.label} ${room.name}`}
          onClick={() => {
            onOpen(room);
          }}
        >
          {action.label}
        </Button>
      </Stack>
    </RowSurface>
  );
}
