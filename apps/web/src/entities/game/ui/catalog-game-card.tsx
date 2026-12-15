import { Box, Button, Typography } from '@mui/material';
import { BetaLabel, RowSurface } from '@shared/ui';
import type { CatalogGame } from '../model/game.ts';

type CatalogGameCardProps = {
  game: CatalogGame;
  onDeal: (game: CatalogGame) => void;
  onOpen?: (game: CatalogGame) => void;
};

export function CatalogGameCard({
  game,
  onDeal,
  onOpen,
}: CatalogGameCardProps) {
  return (
    <RowSurface>
      <Box
        component={onOpen ? 'button' : 'div'}
        type={onOpen ? 'button' : undefined}
        aria-label={
          onOpen
            ? `${game.title}${game.beta ? ' beta' : ''} rules`
            : undefined
        }
        onClick={
          onOpen
            ? () => {
                onOpen(game);
              }
            : undefined
        }
        sx={{
          flex: '1 1 180px',
          minWidth: 0,
          m: 0,
          p: 0,
          border: 0,
          background: 'none',
          color: 'inherit',
          font: 'inherit',
          textAlign: 'left',
          cursor: onOpen ? 'pointer' : undefined,
        }}
      >
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            minWidth: 0,
          }}
        >
          <Typography sx={{ fontWeight: 700 }}>{game.title}</Typography>
          {game.beta ? <BetaLabel /> : null}
        </Box>
        <Typography variant="body2" color="text.secondary">
          {game.blurb}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {game.playersLabel}
        </Typography>
      </Box>
      <Button
        variant="outlined"
        size="small"
        onClick={() => {
          onDeal(game);
        }}
      >
        Play
      </Button>
    </RowSurface>
  );
}
