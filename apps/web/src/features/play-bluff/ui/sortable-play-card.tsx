import { Box } from '@mui/material';
import { useSortable } from '@dnd-kit/react/sortable';
import { cardName, PlayingCard, type PlayingCardData } from '@entities/bluff';

type SortablePlayCardProps = {
  card: PlayingCardData;
  index: number;
};

export function SortablePlayCard({ card, index }: SortablePlayCardProps) {
  const { ref, isDragging } = useSortable({
    id: card.id,
    index,
    group: 'play',
    transition: { duration: 250, easing: 'cubic-bezier(0.25, 1, 0.5, 1)' },
  });

  return (
    <Box
      ref={ref}
      role="listitem"
      aria-label={cardName(card)}
      sx={{
        opacity: isDragging ? 0.28 : 1,
        outline: isDragging ? '2px dashed' : '2px solid transparent',
        outlineColor: 'primary.main',
        outlineOffset: 6,
        borderRadius: '10px',
        cursor: isDragging ? 'grabbing' : 'grab',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      <PlayingCard card={card} size="play" />
    </Box>
  );
}
