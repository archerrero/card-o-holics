import { Box, Button, Typography } from '@mui/material';
import { BetaLabel, RowSurface } from '@shared/ui';
import { gameIsBeta } from '../model/catalog.ts';
import type { PlayedGame } from '../model/game.ts';

type PlayedGameRowProps = {
  game: PlayedGame;
  onPlayAgain: (game: PlayedGame) => void;
};

export function PlayedGameRow({ game, onPlayAgain }: PlayedGameRowProps) {
  return (
    <RowSurface>
      <Typography component="div" sx={{ flex: '1 1 180px', minWidth: 0 }}>
        <Box
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            minWidth: 0,
          }}
        >
          <Typography sx={{ fontWeight: 700 }}>{game.title}</Typography>
          {gameIsBeta(game.catalogGameId) ? <BetaLabel /> : null}
        </Box>
        <Typography variant="body2" color="text.secondary">
          {game.playedAtLabel} · with {game.playedWith}
        </Typography>
        <Typography variant="body2">{game.outcome}</Typography>
      </Typography>
      <Button
        variant="outlined"
        size="small"
        onClick={() => {
          onPlayAgain(game);
        }}
      >
        Play again
      </Button>
    </RowSurface>
  );
}
