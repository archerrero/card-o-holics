import { Box } from '@mui/material';
import { CatalogGameCard, type CatalogGame } from '@entities/game';
import { SectionPanel } from '@shared/ui';
import { useRecommendedGames } from '../model/use-recommended-games.ts';
import { homeListSx } from './home-list-sx.ts';
import { LoadableBody } from './loadable-body.tsx';

type RecommendedGamesSectionProps = {
  onDeal: (game: CatalogGame) => void;
};

export function RecommendedGamesSection({
  onDeal,
}: RecommendedGamesSectionProps) {
  const games = useRecommendedGames();

  return (
    <SectionPanel
      heading="section"
      title="Recommended"
      description="Good with a few friends."
    >
      <LoadableBody
        state={games}
        loadingLabel="Loading recommended games"
        empty="No recommendations yet."
      >
        {(items) => (
          <Box
            component="ul"
            sx={{
              ...homeListSx,
              display: 'grid',
              gap: 1.25,
              gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
            }}
          >
            {items.map((game) => (
              <CatalogGameCard key={game.id} game={game} onDeal={onDeal} />
            ))}
          </Box>
        )}
      </LoadableBody>
    </SectionPanel>
  );
}
