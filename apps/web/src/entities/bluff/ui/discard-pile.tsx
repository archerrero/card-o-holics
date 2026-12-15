import { Box, Typography } from '@mui/material';
import { sortHand, type PlayingCard as PlayingCardData } from '../model/table.ts';
import { PlayingCard } from './playing-card.tsx';

type DiscardPileProps = {
  cards: readonly PlayingCardData[];
};

export function DiscardPile({ cards }: DiscardPileProps) {
  const ranks = discardedRanks(cards);

  return (
    <Box
      title="A full set of one rank lands here. Aces stay in your hand."
      sx={{
        flex: '0 0 auto',
        alignSelf: 'flex-start',
        width: '100%',
        minWidth: 0,
        pt: 0.25,
      }}
    >
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ display: 'block', mb: 0.25, textAlign: 'right', lineHeight: 1.4 }}
      >
        Discard
      </Typography>
      {ranks.length === 0 ? (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', textAlign: 'right' }}
        >
          Empty
        </Typography>
      ) : (
        <Box
          role="list"
          aria-label="Discarded ranks"
          sx={{
            display: 'flex',
            justifyContent: 'flex-end',
            overflow: 'hidden',
          }}
        >
          {ranks.map((card, index) => (
            <Box
              key={card.rank}
              role="listitem"
              aria-label={`${card.rank} discarded`}
              sx={{
                ml: index === 0 ? 0 : '-22px',
                zIndex: index,
                flexShrink: 0,
              }}
            >
              <PlayingCard card={card} size="mini" />
            </Box>
          ))}
        </Box>
      )}
    </Box>
  );
}

function discardedRanks(cards: readonly PlayingCardData[]): PlayingCardData[] {
  const seen = new Set<string>();
  const ranks: PlayingCardData[] = [];

  for (const card of sortHand(cards)) {
    if (seen.has(card.rank)) {
      continue;
    }

    seen.add(card.rank);
    ranks.push(card);
  }

  return ranks;
}
