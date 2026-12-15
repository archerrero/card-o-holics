import { Button, Chip, Stack, Typography } from '@mui/material';
import { BetaLabel, RowSurface } from '@shared/ui';
import type { Room } from '../model/room.ts';

type RoomCardProps = {
  room: Room;
  onSitDown: (room: Room) => void;
};

export function RoomCard({ room, onSitDown }: RoomCardProps) {
  const openSeats = room.seatCount - room.playerCount;
  const isFull = openSeats <= 0;

  return (
    <RowSurface>
      <Stack spacing={0.5} sx={{ flex: '1 1 180px', minWidth: 0 }}>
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
        <Chip
          size="small"
          variant="outlined"
          color="primary"
          label={`${room.playerCount} of ${room.seatCount} in`}
          sx={{ alignSelf: 'flex-start' }}
        />
      </Stack>
      <Button
        variant="outlined"
        size="small"
        disabled={isFull}
        onClick={() => {
          onSitDown(room);
        }}
      >
        {isFull ? 'Full' : 'Join'}
      </Button>
    </RowSurface>
  );
}
