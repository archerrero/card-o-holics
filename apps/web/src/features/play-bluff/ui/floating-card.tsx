import { Box } from '@mui/material';
import { PlayingCard, type PlayingCardData } from '@entities/bluff';

type FloatingCardProps = {
  card: PlayingCardData;
};

export function FloatingCard({ card }: FloatingCardProps) {
  return (
    <Box
      sx={{
        transform: 'rotate(-6deg) scale(1.08)',
        filter: 'drop-shadow(0 18px 28px rgba(28, 25, 23, 0.35))',
        cursor: 'grabbing',
        pointerEvents: 'none',
      }}
    >
      <PlayingCard card={card} size="play" />
    </Box>
  );
}
