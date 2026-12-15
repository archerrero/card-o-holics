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
  countChoices,
  heldSuits,
  rankName,
  ranks,
  suitLabels,
  suits,
  type BooksTable,
  type Rank,
  type Suit,
} from '../model/table.ts';

type AskDialogProps = {
  table: BooksTable;
  open: boolean;
  rank: Rank | null;
  namedSuits: readonly Suit[];
  onClose: () => void;
  onRank: (rank: Rank) => void;
  onClearRank: () => void;
  onAsk: (targetId: string) => void;
  onGuess: (count: number) => void;
  onToggleSuit: (suit: Suit) => void;
  onName: () => void;
};

export function AskDialog({
  table,
  open,
  rank,
  namedSuits,
  onClose,
  onRank,
  onClearRank,
  onAsk,
  onGuess,
  onToggleSuit,
  onName,
}: AskDialogProps) {
  const locked = table.canGuess || table.canName;

  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!locked) {
          onClose();
        }
      }}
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
      {table.canName && table.ask?.step === 'suits' ? (
        <SuitStep
          table={table}
          namedSuits={namedSuits}
          onToggleSuit={onToggleSuit}
          onName={onName}
        />
      ) : null}
      {table.canGuess && table.ask?.step === 'count' ? (
        <CountStep table={table} onGuess={onGuess} />
      ) : null}
      {table.canAsk && rank ? (
        <PlayerStep
          table={table}
          rank={rank}
          onAsk={onAsk}
          onClearRank={onClearRank}
          onClose={onClose}
        />
      ) : null}
      {table.canAsk && !rank ? (
        <RankStep table={table} onRank={onRank} onClose={onClose} />
      ) : null}
    </Dialog>
  );
}

function RankStep({
  table,
  onRank,
  onClose,
}: {
  table: BooksTable;
  onRank: (rank: Rank) => void;
  onClose: () => void;
}) {
  const held = ranksInHand(table);

  return (
    <>
      <DialogTitle>Ask for a rank</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Typography color="text.secondary">
            Choose a rank you hold, then who you want to ask.
          </Typography>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              gap: 1,
            }}
          >
            {held.map((rank) => (
              <Button
                key={rank}
                variant="outlined"
                onClick={() => {
                  onRank(rank);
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
    </>
  );
}

function PlayerStep({
  table,
  rank,
  onAsk,
  onClearRank,
  onClose,
}: {
  table: BooksTable;
  rank: Rank;
  onAsk: (targetId: string) => void;
  onClearRank: () => void;
  onClose: () => void;
}) {
  const others = table.players.filter((player) => player.id !== table.you.id);

  return (
    <>
      <DialogTitle>Ask for {rankName(rank)}</DialogTitle>
      <DialogContent>
        <Stack spacing={1.25}>
          <Typography color="text.secondary">
            Who should give you their {rankName(rank)}?
          </Typography>
          {others.map((player) => (
            <Button
              key={player.id}
              variant="outlined"
              onClick={() => {
                onAsk(player.id);
              }}
              sx={{ minHeight: 48, justifyContent: 'space-between' }}
            >
              <span>{player.nickname}</span>
              <Typography component="span" variant="body2" color="text.secondary">
                {player.cardCount === 1 ? '1 card' : `${player.cardCount} cards`}
              </Typography>
            </Button>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClearRank}>Different rank</Button>
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </>
  );
}

function CountStep({
  table,
  onGuess,
}: {
  table: BooksTable;
  onGuess: (count: number) => void;
}) {
  const ask = table.ask?.step === 'count' ? table.ask : null;
  const held = ask
    ? table.you.hand.filter((card) => card.rank === ask.rank).length
    : 0;
  const target = ask
    ? table.players.find((player) => player.id === ask.targetId)?.nickname
    : null;

  return (
    <>
      <DialogTitle>How many?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Typography color="text.secondary">
            {target ?? 'They'} have some {ask ? rankName(ask.rank) : 'cards'}. How
            many?
          </Typography>
          <Stack direction="row" spacing={1}>
            {countChoices(held).map((count) => (
              <Button
                key={count}
                variant="contained"
                onClick={() => {
                  onGuess(count);
                }}
                sx={{ minHeight: 48, minWidth: 72, fontWeight: 700 }}
              >
                {count}
              </Button>
            ))}
          </Stack>
        </Stack>
      </DialogContent>
    </>
  );
}

function SuitStep({
  table,
  namedSuits,
  onToggleSuit,
  onName,
}: {
  table: BooksTable;
  namedSuits: readonly Suit[];
  onToggleSuit: (suit: Suit) => void;
  onName: () => void;
}) {
  const ask = table.ask?.step === 'suits' ? table.ask : null;
  const mine = ask ? heldSuits(table.you.hand, ask.rank) : new Set<Suit>();
  const ready = ask !== null && namedSuits.length === ask.count;

  return (
    <>
      <DialogTitle>
        {ask
          ? `Name ${ask.count} ${ask.count === 1 ? 'suit' : 'suits'}`
          : 'Name the suits'}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <Typography color="text.secondary">
            Suits you already hold stay out.
          </Typography>
          <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
            {suits.map((suit) => (
              <Button
                key={suit}
                variant={namedSuits.includes(suit) ? 'contained' : 'outlined'}
                disabled={mine.has(suit)}
                onClick={() => {
                  onToggleSuit(suit);
                }}
                sx={{ minHeight: 44 }}
              >
                {suitLabels[suit]}
              </Button>
            ))}
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="contained" disabled={!ready} onClick={onName}>
          Name suits
        </Button>
      </DialogActions>
    </>
  );
}

function ranksInHand(table: BooksTable): Rank[] {
  const present = new Set(table.you.hand.map((card) => card.rank));

  return ranks.filter((rank) => present.has(rank));
}
