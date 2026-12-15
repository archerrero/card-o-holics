import { AppBar, Box, Container, Tab, Tabs, Toolbar } from '@mui/material';
import { useLayoutEffect, useRef } from 'react';
import { Link as RouterLink, Outlet, useLocation } from 'react-router';
import logoUrl from '@shared/images/logo.svg';

const tabs = [
  { label: 'Home', to: '/' },
  { label: 'Lobby', to: '/lobby' },
  { label: 'Games', to: '/game' },
  { label: 'Friends', to: '/friends' },
  { label: 'Account', to: '/account' },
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

function isGameRoute(pathname: string): boolean {
  return pathname === '/game' || pathname.startsWith('/game/');
}

export function AppShell() {
  const { pathname } = useLocation();
  const stage = isGameRoute(pathname);
  const headerRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const header = headerRef.current;

    if (!header) {
      return;
    }

    const syncHeaderHeight = () => {
      document.documentElement.style.setProperty(
        '--shell-header-height',
        `${header.offsetHeight}px`,
      );
    };

    syncHeaderHeight();
    const observer = new ResizeObserver(syncHeaderHeight);
    observer.observe(header);

    return () => {
      observer.disconnect();
      document.documentElement.style.removeProperty('--shell-header-height');
    };
  }, []);

  return (
    <Box
      sx={{
        minHeight: '100vh',
        height: stage ? '100dvh' : undefined,
        display: stage ? 'flex' : undefined,
        flexDirection: stage ? 'column' : undefined,
        overflow: stage ? 'hidden' : undefined,
        backgroundColor: 'transparent',
      }}
    >
      <AppBar
        ref={headerRef}
        position="sticky"
        elevation={0}
        sx={{ zIndex: (theme) => theme.zIndex.appBar }}
      >
        <Toolbar
          sx={{
            gap: 2,
            minHeight: { xs: 64, sm: 76 },
            flexWrap: 'wrap',
            py: { xs: 1.25, sm: 0 },
          }}
        >
          <Box
            component={RouterLink}
            to="/"
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              flexShrink: 0,
              mr: 'auto',
              lineHeight: 0,
            }}
          >
            <Box
              component="img"
              src={logoUrl}
              alt="Card-o-holics"
              sx={{
                display: 'block',
                height: { xs: 36, sm: 44 },
                width: 'auto',
              }}
            />
          </Box>
          <Tabs
            value={selectedTab(pathname)}
            textColor="inherit"
            aria-label="Card-o-holics sections"
            sx={{
              ml: { sm: 'auto' },
              width: { xs: '100%', sm: 'auto' },
              minHeight: 44,
              p: 0.5,
              borderRadius: 999,
              border: '1px solid rgba(28, 25, 23, 0.08)',
              backgroundColor: '#ffffff',
              '& .MuiTabs-indicator': { display: 'none' },
              '& .MuiTabs-list': { justifyContent: 'space-between' },
              '& .MuiTab-root': {
                color: 'text.secondary',
                minHeight: 36,
                px: 2,
              },
              '& .MuiTab-root.Mui-selected': {
                color: 'primary.contrastText',
                backgroundColor: 'primary.main',
              },
            }}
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
        </Toolbar>
      </AppBar>
      <Box
        sx={{
          isolation: 'isolate',
          position: 'relative',
          display: stage ? 'flex' : 'block',
          flex: stage ? 1 : undefined,
          flexDirection: stage ? 'column' : undefined,
          width: '100%',
          minHeight: stage ? 0 : undefined,
        }}
      >
      <Box
        aria-hidden
        sx={{
          position: 'fixed',
          inset: 0,
          zIndex: 0,
          pointerEvents: 'none',
          backgroundImage:
            'radial-gradient(ellipse 55% 40% at 100% -10%, rgba(255, 90, 54, 0.16), transparent 55%)',
        }}
      />
      {stage ? (
        <Box
          component="main"
          sx={{
            position: 'relative',
            zIndex: 1,
            boxSizing: 'border-box',
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            width: '100%',
            minHeight: 0,
            overflow: 'auto',
            pl: 'max(8px, env(safe-area-inset-left))',
            pr: 'max(8px, env(safe-area-inset-right))',
            pt: { xs: 1, sm: 1.5 },
            pb: 'max(8px, env(safe-area-inset-bottom))',
          }}
        >
          <Outlet />
        </Box>
      ) : (
        <Container
          component="main"
          maxWidth="lg"
          sx={{ position: 'relative', zIndex: 1, py: { xs: 3, md: 6 } }}
        >
          <Outlet />
        </Container>
      )}
      </Box>
    </Box>
  );
}
