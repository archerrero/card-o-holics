import { Box } from '@mui/material';
import type { BluffTable } from '@entities/bluff';
import { SeatCard } from './seat-card.tsx';

type SeatListProps = {
  table: BluffTable;
  onlineUserIds: readonly string[];
  onSeat: (id: string, node: HTMLDivElement | null) => void;
};

export function SeatList({ table, onlineUserIds, onSeat }: SeatListProps) {
  const onlineIds = new Set(onlineUserIds);

  return (
    <Box
      sx={{
        display: 'flex',
        flex: '0 0 auto',
        flexWrap: 'wrap',
        alignContent: 'flex-start',
        gap: 1,
        minWidth: 0,
        pt: 0.5,
        pb: 0,
      }}
    >
      {table.players.map((player) => (
        <SeatCard
          key={player.id}
          player={player}
          table={table}
          online={onlineIds.has(player.id)}
          onSeat={onSeat}
        />
      ))}
    </Box>
  );
}
