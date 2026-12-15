import { Box } from '@mui/material';
import { cardName, type PlayingCard as Card } from '../model/table.ts';

const symbols = {
  clubs: '♣',
  diamonds: '♦',
  hearts: '♥',
  spades: '♠',
} as const;

type CardSize = 'mini' | 'compact' | 'regular' | 'play';

type PlayingCardProps = {
  card?: Card;
  faceDown?: boolean;
  label?: string;
  selected?: boolean;
  fresh?: boolean;
  compact?: boolean;
  size?: Exclude<CardSize, 'regular'>;
  disabled?: boolean;
  onClick?: () => void;
};

const cardBox = {
  mini: {
    width: 34,
    height: 48,
    padding: 0.35,
    radius: '3px',
    rank: '0.7rem',
    pip: '0.95rem',
    shadow: '0 2px 6px rgba(28, 25, 23, 0.1)',
  },
  compact: {
    width: 58,
    height: 82,
    padding: 0.6,
    radius: '4px',
    rank: '0.95rem',
    pip: '1.35rem',
    shadow: '0 6px 14px rgba(28, 25, 23, 0.06)',
  },
  regular: {
    width: { xs: 64, sm: 76 },
    height: { xs: 92, sm: 108 },
    padding: 0.8,
    radius: '8px',
    rank: '1.05rem',
    pip: '1.7rem',
    shadow: '0 6px 14px rgba(28, 25, 23, 0.06)',
  },
  play: {
    width: { xs: 104, sm: 128 },
    height: { xs: 148, sm: 182 },
    padding: 1,
    radius: '10px',
    rank: '1.35rem',
    pip: '2.2rem',
    shadow: '0 10px 22px rgba(28, 25, 23, 0.1)',
  },
} as const;

function cardSizeOf(compact: boolean, size?: PlayingCardProps['size']): CardSize {
  if (size) {
    return size;
  }

  return compact ? 'compact' : 'regular';
}

type FlipSize = 'compact' | 'regular' | 'play';

type FlippingCardProps = {
  before: Card | null;
  after: Card | null;
  turning: boolean;
  compact?: boolean;
  size?: FlipSize;
  label?: string;
  onClick?: () => void;
};

export function PlayingCard({
  card,
  faceDown = false,
  label,
  selected = false,
  fresh = false,
  compact = false,
  size,
  disabled = false,
  onClick,
}: PlayingCardProps) {
  const fitted = cardSizeOf(compact, size);
  const scale = cardBox[fitted];
  const mini = fitted === 'mini';

  if (faceDown || !card) {
    return (
      <Box
        component={onClick ? 'button' : 'div'}
        type={onClick ? 'button' : undefined}
        aria-label={label ?? 'Face-down card'}
        aria-pressed={onClick ? false : undefined}
        disabled={onClick ? disabled : undefined}
        onClick={onClick}
        sx={{
          width: scale.width,
          height: scale.height,
          border: '1px solid rgba(255,255,255,0.18)',
          borderRadius: scale.radius,
          backgroundColor: '#243042',
          backgroundImage:
            'repeating-linear-gradient(135deg, rgba(255,255,255,0.14) 0 2px, transparent 2px 10px)',
          boxShadow: scale.shadow,
          opacity: disabled ? 0.55 : 1,
          filter: disabled ? 'grayscale(1)' : 'none',
          cursor: onClick && !disabled ? 'pointer' : 'default',
          flexShrink: 0,
          font: 'inherit',
          p: 0,
        }}
      />
    );
  }

  const red = card.suit === 'hearts' || card.suit === 'diamonds';
  const symbol = symbols[card.suit];

  return (
    <Box
      component={onClick ? 'button' : 'div'}
      type={onClick ? 'button' : undefined}
      aria-label={
        label ?? (fresh ? `New card, ${cardName(card)}` : cardName(card))
      }
      aria-pressed={onClick ? selected : undefined}
      disabled={onClick ? disabled : undefined}
      onClick={onClick}
      sx={{
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: mini ? 'flex-start' : 'space-between',
        width: scale.width,
        height: scale.height,
        p: scale.padding,
        border: '1px solid',
        borderColor: disabled
          ? 'rgba(28, 25, 23, 0.1)'
          : selected || fresh
            ? 'primary.main'
            : 'rgba(28, 25, 23, 0.14)',
        borderRadius: scale.radius,
        backgroundColor: disabled ? '#e7e5e4' : '#fffdfb',
        color: disabled ? '#a8a29e' : red ? '#c4233a' : '#1c1917',
        boxShadow: disabled
          ? 'none'
          : selected
            ? '0 10px 18px rgba(255, 90, 54, 0.18)'
            : scale.shadow,
        transform: selected && !disabled ? 'translateY(-8px)' : 'none',
        transition:
          'background-color 160ms ease, color 160ms ease, transform 160ms ease, box-shadow 160ms ease',
        cursor: onClick && !disabled ? 'pointer' : 'default',
        '&:disabled': {
          color: '#a8a29e',
          opacity: 1,
        },
        font: 'inherit',
        textAlign: 'left',
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          fontWeight: 700,
          fontSize: scale.rank,
          lineHeight: 1,
        }}
      >
        {card.rank}
        <Box component="span" sx={{ display: 'block', fontSize: '0.85em' }}>
          {symbol}
        </Box>
      </Box>
      {mini ? null : (
        <Box
          aria-hidden
          sx={{
            alignSelf: 'center',
            fontSize: scale.pip,
            lineHeight: 1,
          }}
        >
          {symbol}
        </Box>
      )}
      {mini ? null : (
        <Box
          aria-hidden
          sx={{
            alignSelf: 'flex-end',
            fontWeight: 700,
            fontSize: scale.rank,
            lineHeight: 1,
            transform: 'rotate(180deg)',
          }}
        >
          {card.rank}
          <Box component="span" sx={{ display: 'block', fontSize: '0.85em' }}>
            {symbol}
          </Box>
        </Box>
      )}
      {fresh ? (
        <Box
          component="span"
          aria-hidden
          sx={{
            position: 'absolute',
            top: 3,
            right: 3,
            px: 0.5,
            borderRadius: '999px',
            backgroundColor: disabled ? '#a8a29e' : 'primary.main',
            color: '#fff',
            fontSize: '0.62rem',
            fontWeight: 700,
            letterSpacing: '0.04em',
            lineHeight: 1.4,
            textTransform: 'uppercase',
            pointerEvents: 'none',
          }}
        >
          New
        </Box>
      ) : null}
    </Box>
  );
}

const cardSize = {
  width: {
    full: { xs: 64, sm: 76 },
    compact: 58,
    play: { xs: 104, sm: 128 },
  },
  height: {
    full: { xs: 92, sm: 108 },
    compact: 82,
    play: { xs: 148, sm: 182 },
  },
} as const;

function flipBox(compact: boolean, size?: FlipSize): 'compact' | 'full' | 'play' {
  if (size === 'play' || size === 'compact') {
    return size;
  }

  return compact ? 'compact' : 'full';
}

function faceProps(fitted: 'compact' | 'full' | 'play'): {
  compact?: boolean;
  size?: 'play';
} {
  if (fitted === 'play') {
    return { size: 'play' };
  }

  if (fitted === 'compact') {
    return { compact: true };
  }

  return {};
}

export function FlippingCard({
  before,
  after,
  turning,
  compact = false,
  size,
  label,
  onClick,
}: FlippingCardProps) {
  const fitted = flipBox(compact, size);
  const face = faceProps(fitted);

  if (before && turning) {
    return (
      <Box sx={{ perspective: '900px' }}>
        <Box
          sx={{
            width: cardSize.width[fitted],
            height: cardSize.height[fitted],
            animation: 'card-spin 640ms cubic-bezier(0.22, 0.8, 0.2, 1)',
            '@keyframes card-spin': {
              from: { transform: 'rotateY(0deg)' },
              to: { transform: 'rotateY(360deg)' },
            },
            '@media (prefers-reduced-motion: reduce)': {
              animation: 'none',
            },
          }}
        >
          <PlayingCard card={before} label={label} {...face} />
        </Box>
      </Box>
    );
  }

  const angle = turning && !before ? 'rotateY(180deg)' : 'rotateY(0deg)';

  return (
    <Box
      sx={{
        width: cardSize.width[fitted],
        height: cardSize.height[fitted],
        perspective: '900px',
        flexShrink: 0,
      }}
    >
      <Box
        sx={{
          position: 'relative',
          width: '100%',
          height: '100%',
          transformStyle: 'preserve-3d',
          transition: 'transform 640ms cubic-bezier(0.22, 0.8, 0.2, 1)',
          transform: angle,
          '@media (prefers-reduced-motion: reduce)': {
            transition: 'none',
          },
        }}
      >
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            '& *': {
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
            },
          }}
        >
          <PlayingCard
            card={before ?? undefined}
            faceDown={!before}
            label={label}
            onClick={turning ? undefined : onClick}
            {...face}
          />
        </Box>
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            transform: 'rotateY(180deg) translateZ(1px)',
            backfaceVisibility: 'hidden',
            WebkitBackfaceVisibility: 'hidden',
            pointerEvents: 'none',
          }}
        >
          <PlayingCard
            card={after ?? undefined}
            faceDown={!after}
            {...face}
          />
        </Box>
      </Box>
    </Box>
  );
}
