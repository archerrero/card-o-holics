import { Button, Typography } from '@mui/material';
import { useState } from 'react';
import { PlayingCard, seatName } from '@entities/bluff';
import { sortHand, type HeartsTable } from '../model/table.ts';
import { PlayTable } from '@shared/ui';
import { useHeartsTable } from '../model/use-hearts-table.ts';

type HeartsTablePanelProps = {
  code: string;
  onFinished: () => void;
};

type Selection = {
  key: string;
  cardIds: string[];
};

const passWords = {
  left: 'to the left',
  right: 'to the right',
  across: 'across the table',
  hold: 'to nobody',
} as const;

export function HeartsTablePanel({ code, onFinished }: HeartsTablePanelProps) {
  const connection = useHeartsTable(code, onFinished);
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
      onPass={connection.pass}
      onPlay={connection.play}
    />
  );
}

function TableView({
  table,
  error,
  onPass,
  onPlay,
}: {
  table: HeartsTable;
  error: string | null;
  onPass: (cardIds: readonly string[]) => void;
  onPlay: (cardId: string) => void;
}) {
  const key = `${table.handNumber}:${table.phase}:${table.currentPlayerId}:${table.you.hand.length}`;
  const [selection, setSelection] = useState<Selection>({ key, cardIds: [] });

  if (selection.key !== key) {
    setSelection({ key, cardIds: [] });
  }

  const limit = table.phase === 'pass' ? 3 : 1;
  const hand = sortHand(table.you.hand);
  const passed = table.players.filter((player) => player.passed).length;
  const cardsOut = table.players.reduce((sum, player) => sum + player.cardCount, 0);

  function toggle(cardId: string) {
    setSelection((current) => {
      if (current.cardIds.includes(cardId)) {
        return {
          ...current,
          cardIds: current.cardIds.filter((id) => id !== cardId),
        };
      }

      if (limit === 1) {
        return { ...current, cardIds: [cardId] };
      }

      if (current.cardIds.length >= limit) {
        return current;
      }

      return { ...current, cardIds: [...current.cardIds, cardId] };
    });
  }

  return (
    <PlayTable
      error={error}
      notice={notice(table, passed, cardsOut)}
      seats={table.players.map((player) => ({
        id: player.id,
        label: player.nickname,
        detail: `${player.cardCount} cards · ${player.score} pts`,
        active:
          table.phase === 'pass'
            ? !player.passed
            : player.id === table.currentPlayerId,
      }))}
      center={
        table.trick.length === 0 ? (
          <Typography color="text.secondary">
            {table.phase === 'pass' ? 'Passing cards.' : 'The trick is open.'}
          </Typography>
        ) : (
          table.trick.map((play) => (
            <PlayingCard key={play.card.id} card={play.card} compact />
          ))
        )
      }
      actions={
        table.phase === 'pass' ? (
          <Button
            variant="contained"
            disabled={!table.canAct || selection.cardIds.length !== 3}
            onClick={() => {
              onPass(selection.cardIds);
            }}
          >
            Pass 3
          </Button>
        ) : (
          <Button
            variant="contained"
            disabled={!table.canAct || selection.cardIds.length !== 1}
            onClick={() => {
              const cardId = selection.cardIds[0];

              if (cardId) {
                onPlay(cardId);
              }
            }}
          >
            Play
          </Button>
        )
      }
    >
      {hand.map((card) => (
        <PlayingCard
          key={card.id}
          card={card}
          selected={selection.cardIds.includes(card.id)}
          disabled={!table.canAct}
          onClick={() => {
            toggle(card.id);
          }}
        />
      ))}
    </PlayTable>
  );
}

function notice(table: HeartsTable, passed: number, cardsOut: number): string {
  if (table.winnerId) {
    return `${seatName(table.players, table.winnerId)} has the lowest score.`;
  }

  if (table.shotBy && table.phase === 'pass') {
    return `${seatName(table.players, table.shotBy)} shot the moon.`;
  }

  if (table.phase === 'pass') {
    return `Hand ${table.handNumber}. Choose 3 cards to pass ${passWords[table.passDirection]}. ${passed} of 4 have passed.`;
  }

  if (!table.canAct) {
    return `Waiting for ${seatName(table.players, table.currentPlayerId)}.`;
  }

  if (table.trick.length === 0 && cardsOut === 52) {
    return 'The two of clubs leads.';
  }

  return table.heartsBroken
    ? 'Play a card. Hearts are broken.'
    : 'Play a card. Hearts are not broken yet.';
}
