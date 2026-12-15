import { Box, Stack, Typography } from '@mui/material';
import type { BluffTable, SeatView } from '@entities/bluff';
import {
  AddFriendButton,
  onlineColor,
  PresenceDot,
  presenceLabel,
} from '@entities/friend';
import { seatSurfaceSx } from '@shared/ui';

type SeatCardProps = {
  player: SeatView;
  table: BluffTable;
  online: boolean;
  onSeat: (id: string, node: HTMLDivElement | null) => void;
};

export function SeatCard({ player, table, online, onSeat }: SeatCardProps) {
  const playing = player.id === table.currentPlayerId;

  return (
    <Box
      ref={(node: HTMLDivElement | null) => {
        onSeat(player.id, node);
      }}
      aria-current={playing ? 'true' : undefined}
      sx={{
        ...seatSurfaceSx,
        flex: '0 0 auto',
        width: 'max-content',
        maxWidth: 210,
        px: 1.25,
        py: 1,
        borderColor: playing ? 'primary.main' : 'rgba(28, 25, 23, 0.08)',
        backgroundColor: playing
          ? 'rgba(255, 90, 54, 0.12)'
          : player.id === table.you.id
            ? 'rgba(255, 90, 54, 0.06)'
            : '#faf8f5',
      }}
    >
      <Stack
        direction="row"
        spacing={0.75}
        sx={{ alignItems: 'center', minWidth: 0 }}
      >
        <PresenceDot online={online} />
        <Typography
          noWrap
          sx={{ minWidth: 0, fontWeight: playing ? 750 : 650 }}
        >
          {player.nickname}
        </Typography>
        {playing ? (
          <Box
            component="span"
            sx={{
              flexShrink: 0,
              px: 0.75,
              borderRadius: 999,
              backgroundColor: 'primary.main',
              color: '#fff',
              fontSize: '0.68rem',
              fontWeight: 700,
              letterSpacing: '0.04em',
              lineHeight: 1.7,
              textTransform: 'uppercase',
            }}
          >
            Playing
          </Box>
        ) : null}
      </Stack>
      <Typography variant="body2" color="text.secondary">
        <Box
          component="span"
          sx={{
            color: online ? onlineColor : 'inherit',
            fontWeight: 650,
          }}
        >
          {presenceLabel(online)}
        </Box>
        {' · '}
        {player.cardCount === 1 ? '1 card' : `${player.cardCount} cards`}
      </Typography>
      <AddFriendButton userId={player.id} viewerId={table.you.id} />
    </Box>
  );
}
