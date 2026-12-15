import { createBrowserRouter } from 'react-router';
import { AccountPage, GoogleReturnPage } from '@pages/account';
import { GamePage } from '@pages/game';
import { FriendsPage } from '@pages/friends';
import { HomePage } from '@pages/home';
import { LobbyPage } from '@pages/lobby';
import { NotFoundPage } from '@pages/not-found';
import { AppShell } from '@widgets/app-shell';

export const router = createBrowserRouter([
  { path: '/account/google', element: <GoogleReturnPage /> },
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'lobby', element: <LobbyPage /> },
      { path: 'game/:code', element: <GamePage /> },
      { path: 'game', element: <GamePage /> },
      { path: 'friends', element: <FriendsPage /> },
      { path: 'account', element: <AccountPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
