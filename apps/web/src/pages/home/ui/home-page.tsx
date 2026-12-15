import { useMutation } from '@apollo/client/react';
import { Box, Stack } from '@mui/material';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAccount } from '@entities/account';
import { gameCatalog, type CatalogGame, type PlayedGame } from '@entities/game';
import type { Room } from '@entities/room';
import { CreateRoomDialog } from '@features/create-room';
import { errorText, JoinRoomDocument } from '@shared/api';
import { notify, notifyError } from '@shared/ui';
import { ActiveRoomsSection } from './active-rooms-section.tsx';
import { HomeWelcome } from './home-welcome.tsx';
import { OnlineFriendsSection } from './online-friends-section.tsx';
import { RecentGamesSection } from './recent-games-section.tsx';
import { RecommendedGamesSection } from './recommended-games-section.tsx';

type CreateRequest = {
  gameId: string | null;
};

export function HomePage() {
  const navigate = useNavigate();
  const account = useAccount();
  const signedIn = account.status === 'ready' && account.account !== null;
  const [joinRoom] = useMutation(JoinRoomDocument);
  const [createRequest, setCreateRequest] = useState<CreateRequest | null>(
    null,
  );
  const [inviteCode, setInviteCode] = useState('');

  function openCreateRoom(gameId: string | null) {
    setCreateRequest({ gameId });
  }

  function sitDown(room: Room) {
    if (!signedIn) {
      notify('Sign in to take a seat.');
      return;
    }

    joinRoom({ variables: { code: room.inviteCode } })
      .then(() => {
        navigate(`/game/${room.inviteCode}`);
      })
      .catch((caught: unknown) => {
        notifyError(errorText(caught, 'Could not join that room'));
      });
  }

  function playAgain(game: PlayedGame) {
    openCreateRoom(game.catalogGameId);
  }

  function dealGame(game: CatalogGame) {
    openCreateRoom(game.id);
  }

  return (
    <>
      <Stack spacing={{ xs: 3, md: 4 }}>
        <HomeWelcome
          inviteCode={inviteCode}
          onInviteCodeChange={setInviteCode}
          onCreateRoom={() => {
            openCreateRoom(null);
          }}
          onJoined={(code) => {
            navigate(`/game/${code}`);
          }}
        />
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            alignItems: 'stretch',
            gridTemplateColumns: {
              xs: '1fr',
              md: 'minmax(0, 1.45fr) minmax(280px, 0.85fr)',
            },
          }}
        >
          <ActiveRoomsSection onSitDown={sitDown} />
          <OnlineFriendsSection />
        </Box>
        <RecentGamesSection onPlayAgain={playAgain} />
        <RecommendedGamesSection onDeal={dealGame} />
      </Stack>
      <CreateRoomDialog
        open={createRequest !== null}
        games={gameCatalog}
        initialGameId={createRequest?.gameId ?? null}
        onClose={() => {
          setCreateRequest(null);
        }}
        onCreated={(code) => {
          setCreateRequest(null);
          navigate(`/game/${code}`);
        }}
      />
    </>
  );
}
