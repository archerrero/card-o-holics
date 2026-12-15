import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import {
  CardStrip,
  PlayingCard,
  sortHand,
  type PlayingCardData,
} from '@entities/bluff';
import {
  AddFriendButton,
  onlineColor,
  PresenceDot,
  presenceLabel,
} from '@entities/friend';
import { notify, seatSurfaceSx } from '@shared/ui';
import { askLine, moveLine, tablePrompt } from '../model/table-copy.ts';
import {
  booksLabel,
  type BooksLast,
  type BooksSeat,
  type BooksTable,
  type Rank,
  type Suit,
} from '../model/table.ts';
import { useBooksTable } from '../model/use-books-table.ts';
import { AskDialog } from './ask-dialog.tsx';

const announcedTurns = new Set<string>();

type BooksTablePanelProps = {
  code: string;
  onlineUserIds: readonly string[];
  onFinished: () => void;
};

type Choice = {
  key: string;
  open: boolean;
  rank: Rank | null;
  suits: Suit[];
};

type LoggedMove = {
  id: string;
  last: BooksLast;
};

export function BooksTablePanel({
  code,
  onlineUserIds,
  onFinished,
}: BooksTablePanelProps) {
  const connection = useBooksTable(code, onFinished);
  const table = connection.table;

  if (!table) {
    return (
      <Typography color="text.secondary">
        {connection.error ?? 'Dealing the cards…'}
      </Typography>
    );
  }

  return (
    <Box
      sx={{
        display: 'flex',
        flex: 1,
        flexDirection: 'column',
        width: '100%',
        minWidth: 0,
        minHeight: 0,
      }}
    >
      <TableView
        table={table}
        onlineUserIds={onlineUserIds}
        error={connection.error}
        onAsk={connection.ask}
        onGuess={connection.guess}
        onName={connection.nameSuits}
      />
    </Box>
  );
}

function TableView({
  table,
  onlineUserIds,
  error,
  onAsk,
  onGuess,
  onName,
}: {
  table: BooksTable;
  onlineUserIds: readonly string[];
  error: string | null;
  onAsk: (targetId: string, rank: string) => void;
  onGuess: (count: number) => void;
  onName: (suits: readonly string[]) => void;
}) {
  const choiceKey = [
    table.currentPlayerId,
    table.phase,
    table.ask?.step ?? 'ask',
    table.ask?.step === 'suits' ? table.ask.count : '',
  ].join(':');
  const [choice, setChoice] = useState<Choice>({
    key: choiceKey,
    open: false,
    rank: null,
    suits: [],
  });
  const [moves, setMoves] = useState<LoggedMove[]>([]);
  const turnKey = `${table.currentPlayerId}:${table.phase}:${table.stockCount}:${table.you.hand.length}`;
  const latestId = table.last ? moveId(table.last) : null;

  useEffect(() => {
    if (!table.canAsk || announcedTurns.has(turnKey)) {
      return;
    }

    announcedTurns.add(turnKey);
    notify("It's your turn.");
  }, [table.canAsk, turnKey]);

  if (choice.key !== choiceKey) {
    const continuing = table.canGuess || table.canName;
    setChoice({
      key: choiceKey,
      open: continuing,
      rank: continuing ? choice.rank : null,
      suits: [],
    });
  }

  if (latestId && table.last && latestId !== moves[0]?.id) {
    setMoves([{ id: latestId, last: table.last }, ...moves]);
  }

  const asking = choice.key === choiceKey ? choice : null;
  const selectedRank = asking?.rank ?? null;
  const namedSuits = asking?.suits ?? [];
  const dialogOpen =
    ((asking?.open ?? false) && table.canAsk) || table.canGuess || table.canName;
  const selectedIds = table.you.hand
    .filter((card) => card.rank === (table.ask?.rank ?? selectedRank))
    .map((card) => card.id);

  function openPlay() {
    setChoice((current) => ({ ...current, open: true, rank: null, suits: [] }));
  }

  function closeAsk() {
    setChoice((current) => ({ ...current, open: false, rank: null, suits: [] }));
  }

  function toggleCard(cardId: string) {
    const card = table.you.hand.find((item) => item.id === cardId);

    if (!card || !table.canAsk) {
      return;
    }

    setChoice((current) => ({ ...current, open: true, rank: card.rank, suits: [] }));
  }

  return (
    <Stack
      spacing={{ xs: 1.25, md: 1.75 }}
      sx={{
        flex: 1,
        width: '100%',
        minWidth: 0,
        minHeight: 0,
        overflow: 'auto',
      }}
    >
      <Typography
        sx={{
          flexShrink: 0,
          fontSize: { xs: '0.95rem', sm: '1.1rem' },
          lineHeight: 1.35,
        }}
      >
        {tablePrompt(table)}
      </Typography>
      <Box
        sx={{
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          gap: 0.75,
          minHeight: 0,
          minWidth: 0,
        }}
      >
        <SeatList table={table} onlineUserIds={onlineUserIds} />
        <Center table={table} moves={moves} />
      </Box>
      {error ? (
        <Alert severity="warning" sx={{ flexShrink: 0 }}>
          {error}
        </Alert>
      ) : null}
      {table.canAsk ? (
        <Button
          variant="contained"
          onClick={openPlay}
          sx={{ minHeight: 44, alignSelf: 'flex-start', flexShrink: 0 }}
        >
          Play
        </Button>
      ) : null}
      <AskDialog
        table={table}
        open={dialogOpen}
        rank={selectedRank}
        namedSuits={namedSuits}
        onClose={closeAsk}
        onRank={(rank) => {
          setChoice((current) => ({ ...current, rank }));
        }}
        onClearRank={() => {
          setChoice((current) => ({ ...current, rank: null, suits: [] }));
        }}
        onAsk={(targetId) => {
          if (selectedRank) {
            onAsk(targetId, selectedRank);
          }
        }}
        onGuess={onGuess}
        onToggleSuit={(suit) => {
          setChoice((current) => ({
            ...current,
            suits: toggleSuit(current.suits, suit, suitLimit(table)),
          }));
        }}
        onName={() => {
          onName(namedSuits);
        }}
      />
      <Hand
        hand={table.you.hand}
        selectedIds={selectedIds}
        disabled={!table.canAsk}
        onToggle={toggleCard}
      />
    </Stack>
  );
}

function SeatList({
  table,
  onlineUserIds,
}: {
  table: BooksTable;
  onlineUserIds: readonly string[];
}) {
  const onlineIds = new Set(onlineUserIds);

  return (
    <Box
      sx={{
        display: 'flex',
        flex: '0 0 auto',
        flexWrap: 'wrap',
        alignContent: 'flex-start',
        gap: 1,
        minWidth: 0,
        pt: 0.5,
      }}
    >
      {table.players.map((player) => (
        <SeatCard
          key={player.id}
          player={player}
          table={table}
          online={onlineIds.has(player.id)}
        />
      ))}
    </Box>
  );
}

function SeatCard({
  player,
  table,
  online,
}: {
  player: BooksSeat;
  table: BooksTable;
  online: boolean;
}) {
  const playing = player.id === table.currentPlayerId;

  return (
    <Box
      sx={{
        ...seatSurfaceSx,
        flex: '0 0 auto',
        width: 'max-content',
        maxWidth: 240,
        px: 1.25,
        py: 1,
        font: 'inherit',
        color: 'inherit',
        textAlign: 'left',
        borderColor: playing ? 'primary.main' : 'rgba(28, 25, 23, 0.08)',
        backgroundColor: playing
          ? 'rgba(255, 90, 54, 0.12)'
          : player.id === table.you.id
            ? 'rgba(255, 90, 54, 0.06)'
            : '#faf8f5',
      }}
    >
      <Stack
        direction="row"
        spacing={0.75}
        sx={{ alignItems: 'center', minWidth: 0 }}
      >
        <PresenceDot online={online} />
        <Typography noWrap sx={{ minWidth: 0, fontWeight: playing ? 750 : 650 }}>
          {player.nickname}
        </Typography>
        {playing ? <PlayingChip /> : null}
      </Stack>
      <Typography variant="body2" color="text.secondary">
        <Box
          component="span"
          sx={{ color: online ? onlineColor : 'inherit', fontWeight: 650 }}
        >
          {presenceLabel(online)}
        </Box>
        {' · '}
        {player.cardCount === 1 ? '1 card' : `${player.cardCount} cards`}
      </Typography>
      <Typography variant="body2" sx={{ fontWeight: 650 }}>
        {booksLabel(player.books)}
      </Typography>
      <Box
        onClick={(event) => {
          event.stopPropagation();
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
        }}
      >
        <AddFriendButton userId={player.id} viewerId={table.you.id} />
      </Box>
    </Box>
  );
}

function PlayingChip() {
  return (
    <Box
      component="span"
      sx={{
        flexShrink: 0,
        px: 0.75,
        borderRadius: 999,
        backgroundColor: 'primary.main',
        color: '#fff',
        fontSize: '0.68rem',
        fontWeight: 700,
        letterSpacing: '0.04em',
        lineHeight: 1.7,
        textTransform: 'uppercase',
      }}
    >
      Playing
    </Box>
  );
}

function Center({ table, moves }: { table: BooksTable; moves: readonly LoggedMove[] }) {
  const pending = askLine(table);
  const lines = [
    ...(pending ? [{ id: 'asking', text: pending, cards: [] as PlayingCardData[] }] : []),
    ...moves.map((move) => ({
      id: move.id,
      text: moveLine(table, move.last),
      cards: move.last.kind === 'hit' ? move.last.cards : [],
    })),
  ];

  return (
    <Box
      sx={{
        display: 'flex',
        flex: 1,
        width: '100%',
        minWidth: 0,
        minHeight: 0,
        gap: 1,
        overflow: 'hidden',
        borderRadius: { xs: 3, md: 4 },
        backgroundColor: 'rgba(28, 25, 23, 0.03)',
        px: { xs: 0.75, sm: 1.25 },
        py: 1,
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0, overflow: 'auto' }}>
        {lines.length === 0 ? (
          <Typography color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
            No asks yet.
          </Typography>
        ) : (
          <Stack spacing={1.5}>
            {lines.map((line, index) => (
              <Box key={line.id}>
                <Typography sx={{ fontWeight: index === 0 ? 700 : 500 }}>
                  {line.text}
                </Typography>
                {line.cards.length > 0 ? (
                  <Box
                    sx={{
                      display: 'flex',
                      gap: 1,
                      mt: 1,
                      flexWrap: 'wrap',
                    }}
                  >
                    {line.cards.map((card) => (
                      <PlayingCard
                        key={card.id}
                        card={card}
                        size={index === 0 ? 'play' : 'mini'}
                      />
                    ))}
                  </Box>
                ) : null}
              </Box>
            ))}
          </Stack>
        )}
      </Box>
      <DeckPile count={table.stockCount} />
    </Box>
  );
}

function DeckPile({ count }: { count: number }) {
  const shown = Math.min(count, 3);

  return (
    <Box sx={{ width: 128, maxWidth: '40%', flexShrink: 0 }}>
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ display: 'block', mb: 0.25, textAlign: 'right', lineHeight: 1.4 }}
      >
        Deck
      </Typography>
      {shown === 0 ? (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ display: 'block', textAlign: 'right' }}
        >
          Empty
        </Typography>
      ) : (
        <>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            {Array.from({ length: shown }, (_, index) => (
              <Box
                key={index}
                sx={{ ml: index === 0 ? 0 : '-18px', zIndex: index, flexShrink: 0 }}
              >
                <PlayingCard faceDown size="mini" label="Deck" />
              </Box>
            ))}
          </Box>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: 'block', textAlign: 'right', mt: 0.5 }}
          >
            {count === 1 ? '1 card' : `${count} cards`}
          </Typography>
        </>
      )}
    </Box>
  );
}

function Hand({
  hand,
  selectedIds,
  disabled,
  onToggle,
}: {
  hand: readonly PlayingCardData[];
  selectedIds: readonly string[];
  disabled: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <Box
      sx={{
        position: 'sticky',
        bottom: 0,
        zIndex: 5,
        flexShrink: 0,
        pt: 1,
        pb: 0.5,
        backgroundColor: '#ffffff',
        borderTop: '1px solid',
        borderColor: 'divider',
      }}
    >
      <CardStrip lift label="Your hand">
        {sortHand(hand).map((card) => (
          <PlayingCard
            key={card.id}
            card={card}
            selected={selectedIds.includes(card.id)}
            disabled={disabled}
            onClick={() => {
              onToggle(card.id);
            }}
          />
        ))}
      </CardStrip>
    </Box>
  );
}

function toggleSuit(current: readonly Suit[], suit: Suit, limit: number): Suit[] {
  if (current.includes(suit)) {
    return current.filter((item) => item !== suit);
  }

  if (current.length >= limit) {
    return [...current];
  }

  return [...current, suit];
}

function suitLimit(table: BooksTable): number {
  return table.ask?.step === 'suits' ? table.ask.count : 0;
}

function moveId(last: BooksLast): string {
  if (last.kind === 'hit') {
    return `hit:${last.askerId}:${last.targetId}:${last.rank}:${last.cards.map((card) => card.id).join(',')}`;
  }

  return `miss:${last.askerId}:${last.targetId}:${last.rank}:${last.step}:${last.drew}`;
}
