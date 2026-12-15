import { Button, Stack, Typography } from '@mui/material';
import {
  KeyboardSensor,
  PointerActivationConstraints,
  PointerSensor,
} from '@dnd-kit/dom';
import { DragDropProvider, DragOverlay } from '@dnd-kit/react';
import { isSortable } from '@dnd-kit/react/sortable';
import { CardStrip, type BluffTable, type PlayingCardData } from '@entities/bluff';
import { draftHint } from '../model/table-copy.ts';
import { AnnounceRankDialog } from './announce-rank-dialog.tsx';
import { FloatingCard } from './floating-card.tsx';
import { SortablePlayCard } from './sortable-play-card.tsx';

const playSensors = [
  PointerSensor.configure({
    activationConstraints(event, source) {
      if (event.pointerType === 'touch') {
        return [new PointerActivationConstraints.Distance({ value: 0 })];
      }

      const fallback = PointerSensor.defaults.activationConstraints;

      if (typeof fallback === 'function') {
        return fallback(event, source);
      }

      return fallback;
    },
  }),
  KeyboardSensor,
];

type PlayControlsProps = {
  table: BluffTable;
  selected: readonly PlayingCardData[];
  picking: boolean;
  announcing: boolean;
  onReorder: (from: number, to: number) => void;
  onPlay: () => void;
  onShuffle: () => void;
  onToggleBluff: () => void;
  onAnnounce: (rank: BluffTable['suggestedRank']) => void;
  onCloseAnnounce: () => void;
};

export function PlayControls({
  table,
  selected,
  picking,
  announcing,
  onReorder,
  onPlay,
  onShuffle,
  onToggleBluff,
  onAnnounce,
  onCloseAnnounce,
}: PlayControlsProps) {
  const cards = new Map(selected.map((card) => [card.id, card]));

  return (
    <Stack spacing={1.25} sx={{ flexShrink: 0, minWidth: 0, width: '100%' }}>
      <Typography variant="body2" color="text.secondary">
        {draftHint(table, selected.length)}
      </Typography>
      <DragDropProvider
        sensors={playSensors}
        onDragEnd={(event) => {
          if (event.canceled) {
            return;
          }

          const source = event.operation.source;

          if (!isSortable(source) || source.initialIndex === source.index) {
            return;
          }

          onReorder(source.initialIndex, source.index);
        }}
      >
        {selected.length > 0 ? (
          <CardStrip label="Cards to play" lift gap={{ xs: 2.5, sm: 3.5 }}>
            {selected.map((card, index) => (
              <SortablePlayCard key={card.id} card={card} index={index} />
            ))}
          </CardStrip>
        ) : null}
        <DragOverlay dropAnimation={{ duration: 220, easing: 'ease' }}>
          {(source) => {
            const card = cards.get(String(source.id));

            if (!card) {
              return null;
            }

            return <FloatingCard card={card} />;
          }}
        </DragOverlay>
      </DragDropProvider>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1}
        sx={{ width: '100%' }}
      >
        <Button
          variant="contained"
          disabled={!table.canPlay || selected.length === 0}
          onClick={onPlay}
          sx={{ minHeight: 44, flex: { sm: 1 } }}
        >
          {table.claim ? 'Play on top' : 'Play'}
        </Button>
        <Button
          variant="outlined"
          disabled={selected.length < 2}
          onClick={onShuffle}
          sx={{ minHeight: 44, flex: { sm: 1 } }}
        >
          Shuffle
        </Button>
        {table.canBluff ? (
          <Button
            variant="contained"
            onClick={onToggleBluff}
            sx={{
              minHeight: 44,
              flex: { sm: 1 },
              bgcolor: '#1c1917',
              color: '#fff',
            }}
          >
            {picking ? 'Cancel' : 'BLUFF'}
          </Button>
        ) : null}
      </Stack>
      <AnnounceRankDialog
        open={announcing}
        suggestedRank={table.suggestedRank}
        discarded={table.discarded}
        onChoose={onAnnounce}
        onClose={onCloseAnnounce}
      />
    </Stack>
  );
}
