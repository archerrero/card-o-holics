import { Box } from '@mui/material';
import type { BuriedLayer } from '../model/buried-layer.ts';
import { PlayingCard } from './playing-card.tsx';

const drop = 18;

type BuriedLayersProps = {
  layers: readonly BuriedLayer[];
  onSlot: (id: string, node: HTMLDivElement | null) => void;
};

export function BuriedLayers({ layers, onSlot }: BuriedLayersProps) {
  return (
    <Box
      aria-label="Underneath"
      sx={{
        position: 'relative',
        width: 148,
        maxWidth: '100%',
        height: 48 + Math.max(0, layers.length - 1) * drop,
      }}
    >
      {layers.map((layer, index) => (
        <Box
          key={layer.key}
          ref={(node: HTMLDivElement | null) => {
            for (const id of layer.cardIds) {
              onSlot(id, node);
            }
          }}
          aria-label={`${layer.count} cards underneath`}
          sx={{
            position: 'absolute',
            left: 0,
            top: index * drop,
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
            animation:
              index === layers.length - 1
                ? 'tuck-left 420ms cubic-bezier(0.22, 0.8, 0.2, 1)'
                : 'none',
            '@keyframes tuck-left': {
              from: { transform: 'translate(36px, -12px)' },
              to: { transform: 'none' },
            },
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {Array.from({ length: Math.min(layer.count, 5) }, (_, cardIndex) => (
              <Box
                key={`${layer.key}-${cardIndex}`}
                sx={{
                  ml: cardIndex === 0 ? 0 : '-20px',
                  zIndex: cardIndex,
                  flexShrink: 0,
                }}
              >
                <PlayingCard faceDown size="mini" />
              </Box>
            ))}
          </Box>
          <Box
            component="span"
            sx={{
              minWidth: 22,
              height: 22,
              px: 0.5,
              borderRadius: 999,
              backgroundColor: '#fff',
              border: '1px solid rgba(28, 25, 23, 0.12)',
              color: 'text.primary',
              fontWeight: 750,
              fontSize: '0.78rem',
              lineHeight: '20px',
              textAlign: 'center',
            }}
          >
            {layer.count}
          </Box>
        </Box>
      ))}
    </Box>
  );
}
