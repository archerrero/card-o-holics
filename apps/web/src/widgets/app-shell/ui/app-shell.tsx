import {
  AppBar,
  Box,
  Container,
  Tab,
  Tabs,
  Toolbar,
  Typography,
} from '@mui/material';
import { Link as RouterLink, Outlet, useLocation } from 'react-router';

const tabs = [
  { label: 'Table', to: '/' },
  { label: 'Lobby', to: '/lobby' },
  { label: 'Game', to: '/game' },
] as const;

function selectedTab(pathname: string): number | false {
  if (pathname === '/') {
    return 0;
  }

  const index = tabs.findIndex(
    (tab) => tab.to !== '/' && pathname.startsWith(tab.to),
  );

  return index === -1 ? false : index;
}

export function AppShell() {
  const { pathname } = useLocation();

  return (
    <Box
      sx={{
        minHeight: '100vh',
        background:
          'radial-gradient(ellipse at top, rgba(224, 177, 90, 0.16), transparent 46%), linear-gradient(180deg, #163224 0%, #0d1f16 55%)',
      }}
    >
      <AppBar position="static" elevation={0}>
        <Toolbar sx={{ gap: 2 }}>
          <Typography
            variant="h6"
            component="h1"
            sx={{ fontWeight: 750, letterSpacing: '0.02em' }}
          >
            ♠ Card-o-holics
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: 'text.secondary',
              display: { xs: 'none', sm: 'block' },
            }}
          >
            Play with friends
          </Typography>
        </Toolbar>
        <Tabs
          value={selectedTab(pathname)}
          variant="scrollable"
          textColor="inherit"
          indicatorColor="primary"
          aria-label="Card-o-holics sections"
          sx={{ px: 1 }}
        >
          {tabs.map((tab) => (
            <Tab
              key={tab.to}
              label={tab.label}
              component={RouterLink}
              to={tab.to}
            />
          ))}
        </Tabs>
      </AppBar>
      <Container component="main" sx={{ py: { xs: 3, sm: 5 } }}>
        <Outlet />
      </Container>
    </Box>
  );
}
