import { AppProviders } from './app-providers.tsx';
import { router } from './router/index.ts';
import { RouterProvider } from 'react-router';

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
