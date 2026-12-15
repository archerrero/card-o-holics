import { ApolloProvider } from '@apollo/client/react';
import { CssBaseline, ThemeProvider } from '@mui/material';
import type { ReactNode } from 'react';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { NoticeListener } from '@features/notices';
import { PresencePulse } from '@features/presence';
import { apolloClient } from '@shared/api';
import { theme } from '@shared/ui';

type AppProvidersProps = {
  children: ReactNode;
};

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ApolloProvider client={apolloClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <NoticeListener />
        <PresencePulse />
        {children}
        <ToastContainer position="top-right" newestOnTop limit={4} />
      </ThemeProvider>
    </ApolloProvider>
  );
}
