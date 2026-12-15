import { useState } from 'react';
import { Box, Button, Stack, Typography } from '@mui/material';
import { JoinRoomForm } from '@features/join-room';
import { welcomeParts } from '../model/greeting.ts';

type HomeWelcomeProps = {
  inviteCode: string;
  onInviteCodeChange: (code: string) => void;
  onCreateRoom: () => void;
  onJoined: (code: string) => void;
};

export function HomeWelcome({
  inviteCode,
  onInviteCodeChange,
  onCreateRoom,
  onJoined,
}: HomeWelcomeProps) {
  const [{ lead, accent }] = useState(() => welcomeParts(new Date()));

  return (
    <Box
      component="section"
      sx={{
        pt: { xs: 1, md: 2 },
        pb: { xs: 1, md: 1 },
      }}
    >
      <Typography variant="overline" sx={{ color: 'primary.main' }}>
        Welcome
      </Typography>
      <Typography
        component="h2"
        sx={{
          mt: 1,
          maxWidth: 720,
          fontWeight: 650,
          fontSize: 'clamp(2.5rem, 6vw, 4rem)',
          lineHeight: 1.02,
          letterSpacing: '-0.04em',
          textWrap: 'balance',
          '@media (prefers-reduced-motion: no-preference)': {
            animation: 'welcome-rise 0.7s ease both',
          },
          '@keyframes welcome-rise': {
            from: { opacity: 0, transform: 'translateY(16px)' },
            to: { opacity: 1, transform: 'none' },
          },
        }}
      >
        {lead}
        {accent ? (
          <>
            {' '}
            <Box
              component="span"
              sx={{
                display: 'inline-block',
                color: 'primary.main',
                '@media (prefers-reduced-motion: no-preference)': {
                  animation: 'welcome-accent 0.8s 0.12s ease both',
                },
                '@keyframes welcome-accent': {
                  from: { opacity: 0, transform: 'translateY(10px)' },
                  to: { opacity: 1, transform: 'none' },
                },
              }}
            >
              {accent}
            </Box>
          </>
        ) : null}
      </Typography>
      <Typography
        color="text.secondary"
        sx={{
          maxWidth: 460,
          mt: 2.5,
          mb: 3.5,
          fontSize: { xs: '1rem', sm: '1.125rem' },
        }}
      >
        Start a room, drop in with a code, or jump into a game that’s already
        going.
      </Typography>
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{ alignItems: { md: 'center' }, position: 'relative' }}
      >
        <Button
          variant="contained"
          size="large"
          onClick={onCreateRoom}
          sx={{ minHeight: 52, px: 3, flexShrink: 0 }}
        >
          Create a room
        </Button>
        <JoinRoomForm
          code={inviteCode}
          onCodeChange={onInviteCodeChange}
          onJoined={onJoined}
        />
      </Stack>
    </Box>
  );
}
