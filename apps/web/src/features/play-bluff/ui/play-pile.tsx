import { Box, Typography } from '@mui/material';
import {
  BuriedLayers,
  DiscardPile,
  FlippingCard,
  playedFor,
  type BluffTable,
  type BuriedLayer,
  type PlayingCardData,
} from '@entities/bluff';
import { pileStatus } from '../model/table-copy.ts';
import type { ShownPile } from '../model/shown-pile.ts';

type PlayPileProps = {
  table: BluffTable;
  pile: ShownPile | null;
  layers: readonly BuriedLayer[];
  picking: boolean;
  pileCleared: boolean;
  hideSlots: ReadonlySet<string>;
  onSlot: (id: string, node: HTMLDivElement | null) => void;
  onTurn: (cardId: string) => void;
};

export function PlayPile({
  table,
  pile,
  layers,
  picking,
  pileCleared,
  hideSlots,
  onSlot,
  onTurn,
}: PlayPileProps) {
  return (
    <Box
      sx={{
        display: 'flex',
        flex: 1,
        flexDirection: 'column',
        width: '100%',
        minWidth: 0,
        minHeight: 0,
        overflow: 'auto',
        pt: 0,
        pb: 0.5,
        borderRadius: { xs: 3, md: 4 },
        backgroundColor: 'rgba(28, 25, 23, 0.03)',
        px: { xs: 0.75, sm: 1.25 },
      }}
    >
      {pile ? (
        <>
          <Typography
            sx={{
              flexShrink: 0,
              pt: 0.75,
              fontWeight: 700,
              fontSize: { xs: '1.02rem', md: '1.28rem' },
              lineHeight: 1.25,
              textAlign: 'center',
            }}
          >
            {playedFor(table.players, pile.claim)}
          </Typography>
          <PileRow
            table={table}
            pile={pile}
            layers={layers}
            picking={picking}
            pileCleared={pileCleared}
            hideSlots={hideSlots}
            onSlot={onSlot}
            onTurn={onTurn}
          />
          <Typography
            aria-live="polite"
            sx={{
              flexShrink: 0,
              pb: 1,
              minHeight: { xs: 44, sm: 48 },
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              textAlign: 'center',
              fontWeight: table.reveal || pile.turnedId ? 750 : 600,
              fontSize: { xs: '1rem', sm: '1.12rem' },
              lineHeight: 1.35,
              color:
                table.reveal || pile.turnedId ? 'text.primary' : 'text.secondary',
            }}
          >
            {pileStatus(table, pile, picking)}
          </Typography>
        </>
      ) : (
        <EmptyCenter discarded={table.discarded} />
      )}
    </Box>
  );
}

function PileRow({
  table,
  pile,
  layers,
  picking,
  pileCleared,
  hideSlots,
  onSlot,
  onTurn,
}: {
  table: BluffTable;
  pile: ShownPile;
  layers: readonly BuriedLayer[];
  picking: boolean;
  pileCleared: boolean;
  hideSlots: ReadonlySet<string>;
  onSlot: (id: string, node: HTMLDivElement | null) => void;
  onTurn: (cardId: string) => void;
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flex: 1,
        alignItems: 'center',
        width: '100%',
        minWidth: 0,
        gap: 1,
        py: 0.5,
      }}
    >
      <Box
        sx={{
          flex: '1 1 0',
          minWidth: 0,
          display: 'flex',
          justifyContent: 'flex-start',
          alignItems: 'center',
        }}
      >
        {!pileCleared && layers.length > 0 ? (
          <BuriedLayers layers={layers} onSlot={onSlot} />
        ) : null}
      </Box>
      {pileCleared ? (
        <Box sx={{ flex: '0 0 auto' }} />
      ) : (
        <Box
          sx={{
            display: 'flex',
            flex: '0 0 auto',
            alignItems: 'center',
            justifyContent: 'center',
            gap: { xs: 1.25, sm: 1.75 },
          }}
        >
          {pile.claim.cards.map((slot, index) => {
            const chosen = pile.turnedId === slot.id;

            return (
              <Box
                key={slot.id}
                ref={(node: HTMLDivElement | null) => {
                  onSlot(slot.id, node);
                }}
                sx={{
                  flexShrink: 0,
                  visibility: hideSlots.has(slot.id) ? 'hidden' : 'visible',
                }}
              >
                <FlippingCard
                  before={slot.card}
                  after={chosen ? pile.face : slot.card}
                  turning={chosen}
                  size="play"
                  label={picking ? `Turn over card ${index + 1}` : undefined}
                  onClick={picking ? () => onTurn(slot.id) : undefined}
                />
              </Box>
            );
          })}
        </Box>
      )}
      <DiscardSlot cards={table.discarded} />
    </Box>
  );
}

function EmptyCenter({
  discarded,
}: {
  discarded: readonly PlayingCardData[];
}) {
  return (
    <Box
      sx={{
        display: 'flex',
        flex: 1,
        alignItems: 'center',
        width: '100%',
        minWidth: 0,
        gap: 1,
      }}
    >
      <Box sx={{ flex: 1 }} />
      <Typography color="text.secondary">The center is empty.</Typography>
      <DiscardSlot cards={discarded} />
    </Box>
  );
}

function DiscardSlot({ cards }: { cards: readonly PlayingCardData[] }) {
  return (
    <Box
      sx={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        justifyContent: 'flex-end',
        alignItems: 'flex-start',
      }}
    >
      <Box sx={{ width: 128, maxWidth: '100%' }}>
        <DiscardPile cards={cards} />
      </Box>
    </Box>
  );
}
