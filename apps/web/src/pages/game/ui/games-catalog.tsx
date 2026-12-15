import { Box } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  CatalogGameCard,
  GameRulesDialog,
  gameCatalog,
  type CatalogGame,
} from '@entities/game';
import { CreateRoomDialog } from '@features/create-room';
import { SectionPanel } from '@shared/ui';

export function GamesCatalog() {
  const navigate = useNavigate();
  const [gameId, setGameId] = useState<string | null>(null);
  const [rulesGame, setRulesGame] = useState<CatalogGame | null>(null);
  const games = gameCatalog.filter((game) => game.playable);

  return (
    <>
      <SectionPanel
        title="Games"
        description="Open a game for the rules, or press Play to start a room."
      >
        <Box
          component="ul"
          sx={{
            listStyle: 'none',
            m: 0,
            p: 0,
            display: 'grid',
            gap: 1.25,
          }}
        >
          {games.map((game) => (
            <CatalogGameCard
              key={game.id}
              game={game}
              onOpen={setRulesGame}
              onDeal={(selected) => {
                setGameId(selected.id);
              }}
            />
          ))}
        </Box>
      </SectionPanel>
      <GameRulesDialog
        game={rulesGame}
        onClose={() => {
          setRulesGame(null);
        }}
        onPlay={(game) => {
          setRulesGame(null);
          setGameId(game.id);
        }}
      />
      <CreateRoomDialog
        open={gameId !== null}
        games={games}
        initialGameId={gameId}
        onClose={() => {
          setGameId(null);
        }}
        onCreated={(code) => {
          setGameId(null);
          navigate(`/game/${code}`);
        }}
      />
    </>
  );
}
