import { Button, Typography } from '@mui/material';
import { useState } from 'react';
import { PlayingCard, seatName } from '@entities/bluff';
import { sortHand, type PresidentTable } from '../model/table.ts';
import { PlayTable } from '@shared/ui';
import { usePresidentTable } from '../model/use-president-table.ts';

type PresidentTablePanelProps = {
  code: string;
  onFinished: () => void;
};

type Selection = {
  key: string;
  cardIds: string[];
};

const rankWords: Record<string, string> = {
  A: 'aces',
  '2': 'twos',
  '3': 'threes',
  '4': 'fours',
  '5': 'fives',
  '6': 'sixes',
  '7': 'sevens',
  '8': 'eights',
  '9': 'nines',
  '10': 'tens',
  J: 'jacks',
  Q: 'queens',
  K: 'kings',
};

export function PresidentTablePanel({
  code,
  onFinished,
}: PresidentTablePanelProps) {
  const connection = usePresidentTable(code, onFinished);
  const table = connection.table;

  if (!table) {
    return (
      <Typography color="text.secondary">
        {connection.error ?? 'Dealing the cards…'}
      </Typography>
    );
  }

  return (
    <TableView
      table={table}
      error={connection.error}
      onPlay={connection.play}
      onPass={connection.pass}
    />
  );
}

function TableView({
  table,
  error,
  onPlay,
  onPass,
}: {
  table: PresidentTable;
  error: string | null;
  onPlay: (cardIds: readonly string[]) => void;
  onPass: () => void;
}) {
  const key = `${table.phase}:${table.currentPlayerId}:${table.pile.map((card) => card.id).join()}:${table.you.hand.length}`;
  const [selection, setSelection] = useState<Selection>({ key, cardIds: [] });

  if (selection.key !== key) {
    setSelection({ key, cardIds: [] });
  }

  const hand = sortHand(table.you.hand);

  return (
    <PlayTable
      error={error}
      notice={notice(table)}
      seats={table.players.map((player) => ({
        id: player.id,
        label: player.nickname,
        detail: player.passed
          ? `${player.cardCount} cards · passed`
          : `${player.cardCount} cards`,
        active: player.id === table.currentPlayerId,
      }))}
      center={
        table.pile.length === 0 ? (
          <Typography color="text.secondary">The pile is clear.</Typography>
        ) : (
          table.pile.map((card) => (
            <PlayingCard key={card.id} card={card} compact />
          ))
        )
      }
      actions={
        <>
          <Button
            variant="contained"
            disabled={!table.canPlay || selection.cardIds.length === 0}
            onClick={() => {
              onPlay(selection.cardIds);
            }}
          >
            Play
          </Button>
          <Button variant="outlined" disabled={!table.canPass} onClick={onPass}>
            Pass
          </Button>
        </>
      }
    >
      {hand.map((card) => (
        <PlayingCard
          key={card.id}
          card={card}
          selected={selection.cardIds.includes(card.id)}
          disabled={!table.canPlay}
          onClick={() => {
            setSelection((current) => ({
              ...current,
              cardIds: current.cardIds.includes(card.id)
                ? current.cardIds.filter((id) => id !== card.id)
                : current.cardIds.length >= 4
                  ? current.cardIds
                  : [...current.cardIds, card.id],
            }));
          }}
        />
      ))}
    </PlayTable>
  );
}

function notice(table: PresidentTable): string {
  if (table.winnerId) {
    return `${seatName(table.players, table.winnerId)} is out.`;
  }

  if (!table.canPlay) {
    return `Waiting for ${seatName(table.players, table.currentPlayerId)}.`;
  }

  if (table.phase === 'lead' || !table.pileRank) {
    return 'Play 1 to 4 cards of one rank. Twos are high.';
  }

  const word = rankWords[table.pileRank] ?? table.pileRank;

  return `Play ${table.pileCount} equal or higher ${word}, or pass.`;
}
