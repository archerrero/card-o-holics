import { Box } from '@mui/material';
import { PlayedGameRow, type PlayedGame } from '@entities/game';
import { SectionPanel } from '@shared/ui';
import { useRecentGames } from '../model/use-recent-games.ts';
import { homeListSx } from './home-list-sx.ts';
import { LoadableBody } from './loadable-body.tsx';

type RecentGamesSectionProps = {
  onPlayAgain: (game: PlayedGame) => void;
};

export function RecentGamesSection({ onPlayAgain }: RecentGamesSectionProps) {
  const games = useRecentGames();

  return (
    <SectionPanel
      heading="section"
      title="Recently played"
      description="Pick up where you left off."
    >
      <LoadableBody
        state={games}
        loadingLabel="Loading recent games"
        empty="No games played yet."
      >
        {(items) => (
          <Box
            component="ul"
            sx={{
              ...homeListSx,
              display: 'grid',
              gap: 1.25,
              gridTemplateColumns: {
                xs: '1fr',
                md: 'repeat(3, minmax(0, 1fr))',
              },
            }}
          >
            {items.map((game) => (
              <PlayedGameRow
                key={game.id}
                game={game}
                onPlayAgain={onPlayAgain}
              />
            ))}
          </Box>
        )}
      </LoadableBody>
    </SectionPanel>
  );
}
