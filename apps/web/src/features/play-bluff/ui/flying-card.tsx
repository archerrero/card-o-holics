import { Box } from '@mui/material';
import { PlayingCard } from '@entities/bluff';
import type { Flight } from '../model/use-card-flights.ts';

type FlyingCardProps = {
  flight: Flight;
};

export function FlyingCard({ flight }: FlyingCardProps) {
  const dx =
    flight.to.x + flight.to.width / 2 - (flight.from.x + flight.from.width / 2);
  const dy =
    flight.to.y +
    flight.to.height / 2 -
    (flight.from.y + flight.from.height / 2);
  const name = `card-fly-${flight.id.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <Box
      sx={{
        position: 'fixed',
        left: flight.from.x + flight.from.width / 2,
        top: flight.from.y + flight.from.height / 2,
        zIndex: 30,
        pointerEvents: 'none',
        transformOrigin: 'center',
        animation: `${name} 640ms cubic-bezier(0.22, 0.8, 0.2, 1) ${flight.delay}ms both`,
        [`@keyframes ${name}`]: {
          from: {
            transform: `translate(-50%, -50%) scale(${flight.scaleFrom})`,
          },
          to: {
            transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(${flight.scaleTo})`,
          },
        },
      }}
    >
      <PlayingCard
        card={flight.card ?? undefined}
        faceDown={!flight.card}
        size="play"
      />
    </Box>
  );
}
