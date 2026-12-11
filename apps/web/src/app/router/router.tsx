import { createBrowserRouter } from 'react-router';
import { GamePage } from '@pages/game';
import { HomePage } from '@pages/home';
import { LobbyPage } from '@pages/lobby';
import { NotFoundPage } from '@pages/not-found';
import { AppShell } from '@widgets/app-shell';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'lobby', element: <LobbyPage /> },
      { path: 'game', element: <GamePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
