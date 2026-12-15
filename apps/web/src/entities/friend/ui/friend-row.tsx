import { Avatar, Box, Stack, Typography } from '@mui/material';
import { presenceLabel, type Friend } from '../model/friend.ts';
import { onlineColor, PresenceDot } from './presence-dot.tsx';

const avatarColors = ['#ffd9cf', '#f3e6d4', '#efe4d8', '#f6ddd6'];

type FriendRowProps = {
  friend: Friend;
};

export function FriendRow({ friend }: FriendRowProps) {
  const label = presenceLabel(friend.online);

  return (
    <Stack
      component="li"
      direction="row"
      spacing={1.5}
      sx={{ alignItems: 'center' }}
    >
      <Box sx={{ position: 'relative', flexShrink: 0 }}>
        <Avatar
          sx={{
            width: 40,
            height: 40,
            bgcolor: avatarColor(friend.name),
            color: '#1c1917',
            fontSize: 14,
            fontWeight: 700,
          }}
        >
          {initials(friend.name)}
        </Avatar>
        <Box sx={{ position: 'absolute', right: 0, bottom: 0, display: 'flex' }}>
          <PresenceDot online={friend.online} ring />
        </Box>
      </Box>
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ fontWeight: 700 }}>{friend.name}</Typography>
        <Typography
          variant="body2"
          sx={{ color: friend.online ? onlineColor : 'text.secondary' }}
        >
          {label}
        </Typography>
      </Box>
    </Stack>
  );
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();
}

function avatarColor(name: string): string {
  const index = name.charCodeAt(0) % avatarColors.length;
  return avatarColors[index] ?? avatarColors[0];
}
