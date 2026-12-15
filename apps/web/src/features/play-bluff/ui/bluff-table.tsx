import { Alert, Box, Stack, Typography } from '@mui/material';
import { useEffect, useState } from 'react';
import type { BluffTable, ClaimRank } from '@entities/bluff';
import { notify } from '@shared/ui';
import { moveCard, shuffleIds, type Draft } from '../model/draft.ts';
import { nextFreshHand, type FreshHand } from '../model/fresh-hand.ts';
import { nextPileState, type PileSnapshot } from '../model/shown-pile.ts';
import { tablePrompt } from '../model/table-copy.ts';
import { bindNode, useCardFlights } from '../model/use-card-flights.ts';
import type { RevealNews } from '../model/reveal-notice.ts';
import { useBluffTable } from '../model/use-bluff-table.ts';
import { FlyingCard } from './flying-card.tsx';
import { PlayerHand } from './player-hand.tsx';
import { PlayControls } from './play-controls.tsx';
import { PlayPile } from './play-pile.tsx';
import { SeatList } from './seat-list.tsx';

const announcedTurns = new Set<string>();
const toldReveals = new Set<string>();

type BluffTablePanelProps = {
  code: string;
  onlineUserIds: readonly string[];
  onFinished: () => void;
};

export function BluffTablePanel({
  code,
  onlineUserIds,
  onFinished,
}: BluffTablePanelProps) {
  const connection = useBluffTable(code, onFinished);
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
        news={connection.news}
        onPlay={connection.play}
        onBluff={connection.bluff}
      />
    </Box>
  );
}

type TableViewProps = {
  table: BluffTable;
  onlineUserIds: readonly string[];
  error: string | null;
  news: RevealNews | null;
  onPlay: (cardIds: readonly string[], rank: string) => void;
  onBluff: (cardId: string) => void;
};

function TableView({
  table,
  onlineUserIds,
  error,
  news,
  onPlay,
  onBluff,
}: TableViewProps) {
  const turnKey = [
    table.currentPlayerId,
    table.phase,
    table.pileCount,
    table.claim?.playerId ?? '',
    table.claim?.count ?? 0,
  ].join(':');
  const [draft, setDraft] = useState<Draft>(() => ({
    key: turnKey,
    cardIds: [],
  }));
  const [picking, setPicking] = useState(false);
  const [announcing, setAnnouncing] = useState(false);
  const [snapshot, setSnapshot] = useState<PileSnapshot>({
    pile: null,
    layers: [],
    seenError: null,
  });
  const [freshHand, setFreshHand] = useState<FreshHand>({
    ready: false,
    known: [],
    fresh: [],
  });
  const handIds = table.you.hand.map((card) => card.id);
  const yours = table.currentPlayerId === table.you.id;

  useEffect(() => {
    if (!yours || table.phase === 'finished' || announcedTurns.has(turnKey)) {
      return;
    }

    announcedTurns.add(turnKey);
    notify("It's your turn.");
  }, [table.phase, turnKey, yours]);

  useEffect(() => {
    if (!news || toldReveals.has(news.id)) {
      return;
    }

    toldReveals.add(news.id);
    notify(news.message, { autoClose: 9000 });
  }, [news]);

  const fresh = nextFreshHand(freshHand, handIds);

  if (fresh) {
    setFreshHand(fresh);
  }

  if (draft.key !== turnKey) {
    setDraft({ key: turnKey, cardIds: [] });
    setPicking(false);
    setAnnouncing(false);
  }

  const nextPile = nextPileState(table, snapshot, error);

  if (nextPile) {
    setSnapshot(nextPile);
  }

  const pile = nextPile?.pile ?? snapshot.pile;
  const layers = nextPile?.layers ?? snapshot.layers;
  const motion = useCardFlights(table, pile, freshHand.fresh);
  const cards = new Map(table.you.hand.map((card) => [card.id, card]));
  const selected = draft.cardIds.flatMap((id) => {
    const card = cards.get(id);
    return card ? [card] : [];
  });

  function toggle(id: string) {
    setDraft((current) => {
      if (current.cardIds.includes(id)) {
        return {
          ...current,
          cardIds: current.cardIds.filter((item) => item !== id),
        };
      }

      if (current.cardIds.length >= 5) {
        return current;
      }

      return { ...current, cardIds: [...current.cardIds, id] };
    });
  }

  function confirmRank(rank: ClaimRank) {
    setAnnouncing(false);
    onPlay(draft.cardIds, rank);
  }

  function playSelected() {
    const continued = table.claim?.rank;

    if (!continued) {
      setAnnouncing(true);
      return;
    }

    onPlay(draft.cardIds, continued);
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
        <SeatList
          table={table}
          onlineUserIds={onlineUserIds}
          onSeat={(id, node) => {
            bindNode(motion.seats.current, id, node);
          }}
        />
        <PlayPile
          table={table}
          pile={pile}
          layers={layers}
          picking={picking}
          pileCleared={motion.pileCleared}
          hideSlots={motion.hideSlots}
          onSlot={(id, node) => {
            bindNode(motion.slots.current, id, node);
          }}
          onTurn={(cardId) => {
            setPicking(false);
            setSnapshot((current) =>
              current.pile
                ? {
                    ...current,
                    pile: { ...current.pile, turnedId: cardId, face: null },
                  }
                : current,
            );
            onBluff(cardId);
          }}
        />
      </Box>
      {error ? (
        <Alert severity="warning" sx={{ flexShrink: 0 }}>
          {error}
        </Alert>
      ) : null}
      {yours && table.phase !== 'finished' ? (
        <PlayControls
          table={table}
          selected={selected}
          picking={picking}
          announcing={announcing}
          onReorder={(from, to) => {
            setDraft((current) => ({
              ...current,
              cardIds: moveCard(current.cardIds, from, to),
            }));
          }}
          onPlay={playSelected}
          onShuffle={() => {
            setDraft((current) => ({
              ...current,
              cardIds: shuffleIds(current.cardIds),
            }));
          }}
          onToggleBluff={() => {
            setPicking((current) => !current);
          }}
          onAnnounce={confirmRank}
          onCloseAnnounce={() => {
            setAnnouncing(false);
          }}
        />
      ) : null}
      <PlayerHand
        hand={table.you.hand}
        freshIds={freshHand.fresh}
        selectedIds={draft.cardIds}
        hiddenIds={motion.hideHand}
        disabled={!yours || table.phase === 'finished'}
        stripRef={motion.handStripRef}
        onCard={(id, node) => {
          bindNode(motion.hands.current, id, node);
        }}
        onToggle={toggle}
      />
      {motion.flights.map((flight) => (
        <FlyingCard key={flight.id} flight={flight} />
      ))}
    </Stack>
  );
}
