import { Box } from '@mui/material';
import type { Ref } from 'react';
import {
  CardStrip,
  PlayingCard,
  sortHand,
  type PlayingCardData,
} from '@entities/bluff';

type PlayerHandProps = {
  hand: readonly PlayingCardData[];
  freshIds: readonly string[];
  selectedIds: readonly string[];
  hiddenIds: ReadonlySet<string>;
  disabled: boolean;
  stripRef: Ref<HTMLDivElement>;
  onCard: (id: string, node: HTMLDivElement | null) => void;
  onToggle: (id: string) => void;
};

export function PlayerHand({
  hand,
  freshIds,
  selectedIds,
  hiddenIds,
  disabled,
  stripRef,
  onCard,
  onToggle,
}: PlayerHandProps) {
  return (
    <Box
      ref={stripRef}
      sx={{
        position: 'sticky',
        bottom: 0,
        zIndex: 5,
        flexShrink: 0,
        pointerEvents: 'auto',
        pt: 1,
        pb: 0.5,
        backgroundColor: '#ffffff',
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <CardStrip lift label="Your hand">
        {sortHand(hand).map((card) => (
          <Box
            key={card.id}
            ref={(node: HTMLDivElement | null) => {
              onCard(card.id, node);
            }}
            sx={{
              display: 'flex',
              flexShrink: 0,
              visibility: hiddenIds.has(card.id) ? 'hidden' : 'visible',
            }}
          >
            <PlayingCard
              card={card}
              fresh={freshIds.includes(card.id)}
              selected={selectedIds.includes(card.id)}
              disabled={disabled}
              onClick={() => {
                onToggle(card.id);
              }}
            />
          </Box>
        ))}
      </CardStrip>
    </Box>
  );
}
