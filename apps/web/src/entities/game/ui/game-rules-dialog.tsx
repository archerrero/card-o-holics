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
import { BetaLabel } from '@shared/ui';
import type { CatalogGame } from '../model/game.ts';

type GameRulesDialogProps = {
  game: CatalogGame | null;
  onClose: () => void;
  onPlay?: (game: CatalogGame) => void;
};

export function GameRulesDialog({
  game,
  onClose,
  onPlay,
}: GameRulesDialogProps) {
  return (
    <Dialog open={game !== null} onClose={onClose} fullWidth maxWidth="sm">
      {game ? (
        <>
          <DialogTitle
            sx={{
              pt: 3,
              px: 3,
              pb: 0,
              fontSize: '2rem',
              lineHeight: 1.1,
              display: 'flex',
              alignItems: 'center',
              gap: 1.25,
            }}
          >
            {game.title}
            {game.beta ? <BetaLabel /> : null}
          </DialogTitle>
          <DialogContent sx={{ pt: 1 }}>
            <Typography variant="body2" color="text.secondary">
              {game.playersLabel}. {game.blurb}
            </Typography>
            <Stack spacing={2} sx={{ mt: 2.5 }}>
              {game.rules.map((rule) => (
                <Box key={rule.heading}>
                  <Typography sx={{ fontWeight: 700 }}>{rule.heading}</Typography>
                  <Stack
                    component="ul"
                    spacing={0.75}
                    sx={{ m: 0, mt: 0.75, pl: 2.25 }}
                  >
                    {rule.lines.map((line) => (
                      <Typography
                        key={line}
                        component="li"
                        variant="body2"
                        color="text.secondary"
                      >
                        {line}
                      </Typography>
                    ))}
                  </Stack>
                </Box>
              ))}
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5 }}>
            <Button type="button" onClick={onClose}>
              Close
            </Button>
            {game.playable && onPlay ? (
              <Button
                type="button"
                variant="contained"
                onClick={() => {
                  onPlay(game);
                }}
              >
                Play
              </Button>
            ) : null}
          </DialogActions>
        </>
      ) : null}
    </Dialog>
  );
}
