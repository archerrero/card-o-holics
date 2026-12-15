import { Button, Typography } from '@mui/material';
import { useState } from 'react';
import { PlayingCard, seatName } from '@entities/bluff';
import { sortHand, type SpadesTable } from '../model/table.ts';
import { PlayTable } from '@shared/ui';
import { useSpadesTable } from '../model/use-spades-table.ts';

type SpadesTablePanelProps = {
  code: string;
  onFinished: () => void;
};

type Selection = {
  key: string;
  cardId: string | null;
};

export function SpadesTablePanel({ code, onFinished }: SpadesTablePanelProps) {
  const connection = useSpadesTable(code, onFinished);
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
      onBid={connection.bid}
      onPlay={connection.play}
    />
  );
}

function TableView({
  table,
  error,
  onBid,
  onPlay,
}: {
  table: SpadesTable;
  error: string | null;
  onBid: (amount: number) => void;
  onPlay: (cardId: string) => void;
}) {
  const key = `${table.handNumber}:${table.phase}:${table.currentPlayerId}:${table.you.hand.length}`;
  const [selection, setSelection] = useState<Selection>({ key, cardId: null });

  if (selection.key !== key) {
    setSelection({ key, cardId: null });
  }

  const hand = sortHand(table.you.hand);

  return (
    <PlayTable
      error={error}
      notice={notice(table)}
      seats={table.players.map((player) => ({
        id: player.id,
        label: seatLabel(table, player.id, player.nickname),
        detail: seatDetail(player),
        active: player.id === table.currentPlayerId,
      }))}
      center={
        table.trick.length === 0 ? (
          <Typography color="text.secondary">
            {table.phase === 'bid' ? 'Bids are open.' : 'The trick is open.'}
          </Typography>
        ) : (
          table.trick.map((play) => (
            <PlayingCard key={play.card.id} card={play.card} compact />
          ))
        )
      }
      actions={
        table.phase === 'bid' ? (
          <>
            {Array.from({ length: 14 }, (_, amount) => (
              <Button
                key={amount}
                variant={amount === 0 ? 'outlined' : 'contained'}
                disabled={!table.canAct}
                onClick={() => {
                  onBid(amount);
                }}
                sx={{ minWidth: 44 }}
              >
                {amount === 0 ? 'Nil' : amount}
              </Button>
            ))}
          </>
        ) : (
          <Button
            variant="contained"
            disabled={!table.canAct || selection.cardId === null}
            onClick={() => {
              if (selection.cardId) {
                onPlay(selection.cardId);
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
          selected={selection.cardId === card.id}
          disabled={!table.canAct || table.phase !== 'play'}
          onClick={() => {
            setSelection((current) => ({
              ...current,
              cardId: current.cardId === card.id ? null : card.id,
            }));
          }}
        />
      ))}
    </PlayTable>
  );
}

function notice(table: SpadesTable): string {
  if (table.winnerId) {
    const team = table.teams.find((item) =>
      item.playerIds.includes(table.winnerId ?? ''),
    );
    const names = team
      ? team.playerIds.map((id) => seatName(table.players, id)).join(' and ')
      : seatName(table.players, table.winnerId);

    return `${names} win.`;
  }

  const scores = table.teams
    .map(
      (team) =>
        `${team.playerIds.map((id) => seatName(table.players, id)).join(' & ')} ${team.score}`,
    )
    .join(' · ');

  if (table.phase === 'bid' && table.canAct) {
    return `Hand ${table.handNumber}. Bid the tricks you will take. ${scores}`;
  }

  if (!table.canAct) {
    return `Waiting for ${seatName(table.players, table.currentPlayerId)}. ${scores}`;
  }

  return table.spadesBroken
    ? `Play a card. Spades are broken. ${scores}`
    : `Play a card. Spades are not broken yet. ${scores}`;
}

function seatLabel(table: SpadesTable, playerId: string, nickname: string): string {
  const mine = table.teams.find((team) => team.playerIds.includes(table.you.id));
  const partner = mine?.playerIds.find((id) => id !== table.you.id);

  return playerId === partner ? `${nickname} · partner` : nickname;
}

function seatDetail(player: SpadesTable['players'][number]): string {
  const bid = player.bid === null ? 'no bid' : player.bid === 0 ? 'nil' : `bid ${player.bid}`;

  return `${player.cardCount} cards · ${bid} · ${player.tricks} tricks`;
}
