import { BetaLabel } from '@shared/ui';
import type { CatalogGame } from '../model/game.ts';

type GameEyebrowProps = {
  game: CatalogGame | undefined;
};

export function GameEyebrow({ game }: GameEyebrowProps) {
  return (
    <>
      {game?.title ?? 'Table'}
      {game?.beta ? <BetaLabel /> : null}
    </>
  );
}
