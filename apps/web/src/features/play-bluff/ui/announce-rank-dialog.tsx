import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import {
  claimRanksLeft,
  suggestedClaimRank,
  type ClaimRank,
  type PlayingCardData,
} from '@entities/bluff';

type AnnounceRankDialogProps = {
  open: boolean;
  suggestedRank: ClaimRank;
  discarded: readonly PlayingCardData[];
  onChoose: (rank: ClaimRank) => void;
  onClose: () => void;
};

export function AnnounceRankDialog({
  open,
  suggestedRank,
  discarded,
  onChoose,
  onClose,
}: AnnounceRankDialogProps) {
  const ranks = claimRanksLeft(discarded);
  const highlighted = suggestedClaimRank(discarded, suggestedRank);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      slotProps={{
        paper: {
          sx: {
            m: { xs: 1.5, sm: 4 },
            width: { xs: 'calc(100% - 24px)' },
            maxHeight: { xs: 'calc(100% - 24px)' },
          },
        },
      }}
    >
      <DialogTitle>Announce a rank</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Typography color="text.secondary">
            Aces cannot be announced. Discarded ranks are left out. The next
            rank is {highlighted}.
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 1,
            }}
          >
            {ranks.map((rank) => (
              <Button
                key={rank}
                variant={rank === highlighted ? 'contained' : 'outlined'}
                aria-label={`Announce ${rank}`}
                onClick={() => {
                  onChoose(rank);
                }}
                sx={{ minHeight: 48, fontWeight: 700, fontSize: '1.05rem' }}
              >
                {rank}
              </Button>
            ))}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}
