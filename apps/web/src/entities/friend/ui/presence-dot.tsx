import { Box } from '@mui/material';

export const onlineColor = '#1f8a4c';
const offlineColor = '#c4bbb4';

type PresenceDotProps = {
  online: boolean;
  /** White ring, for a dot that sits on an avatar. */
  ring?: boolean;
};

export function PresenceDot({ online, ring = false }: PresenceDotProps) {
  return (
    <Box
      component="span"
      aria-hidden
      sx={{
        width: 10,
        height: 10,
        borderRadius: '50%',
        flexShrink: 0,
        backgroundColor: online ? onlineColor : offlineColor,
        boxShadow: ring
          ? '0 0 0 2px #ffffff'
          : online
            ? '0 0 0 3px rgba(31, 138, 76, 0.18)'
            : 'none',
      }}
    />
  );
}
