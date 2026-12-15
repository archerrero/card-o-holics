import type {
  BluffTable,
  BuriedLayer,
  ClaimView,
  PileCard,
  PlayingCardData,
} from '@entities/bluff';

export type ShownPile = {
  key: string;
  claim: ClaimView;
  buried: PileCard[];
  turnedId: string | null;
  face: PlayingCardData | null;
};

export type PileSnapshot = {
  pile: ShownPile | null;
  layers: BuriedLayer[];
  seenError: string | null;
};

export function claimKey(claim: ClaimView): string {
  return `${claim.playerId}:${claim.cards.map((slot) => slot.id).join(',')}`;
}

export function nextPileState(
  table: BluffTable,
  current: PileSnapshot,
  error: string | null,
): PileSnapshot | null {
  let pile = current.pile;
  let layers = current.layers;
  let seenError = current.seenError;
  let changed = false;

  if (table.claim) {
    const key = claimKey(table.claim);

    if (!pile || pile.key !== key) {
      if (table.buried.length === 0) {
        if (layers.length > 0) {
          layers = [];
          changed = true;
        }
      } else if (pile && pile.key !== key) {
        const layer = layerFrom(pile);

        if (!layers.some((item) => item.key === layer.key)) {
          layers = [...layers, layer];
          changed = true;
        }
      } else if (layers.length === 0) {
        layers = [restoredLayer(table.buried)];
        changed = true;
      }

      pile = {
        key,
        claim: table.claim,
        buried: table.buried,
        turnedId: null,
        face: null,
      };
      changed = true;
    } else if (error && error !== seenError && pile.turnedId && !pile.face) {
      seenError = error;
      pile = { ...pile, turnedId: null };
      changed = true;
    }
  } else if (table.reveal && pile && pile.face?.id !== table.reveal.card.id) {
    pile = {
      ...pile,
      turnedId: table.reveal.card.id,
      face: table.reveal.card,
    };
    changed = true;

    if (layers.length > 0) {
      layers = [];
    }
  } else if (!table.reveal && pile) {
    pile = null;
    changed = true;

    if (layers.length > 0) {
      layers = [];
    }
  }

  const showingTurn = Boolean(current.pile?.turnedId && !current.pile.face);

  if (error !== seenError && !showingTurn) {
    seenError = error;
    changed = true;
  }

  if (!changed) {
    return null;
  }

  return { pile, layers, seenError };
}

function layerFrom(pile: ShownPile): BuriedLayer {
  return {
    key: pile.key,
    count: pile.claim.count,
    cardIds: pile.claim.cards.map((slot) => slot.id),
  };
}

function restoredLayer(buried: readonly PileCard[]): BuriedLayer {
  return {
    key: `restored:${buried.map((slot) => slot.id).join(',')}`,
    count: buried.length,
    cardIds: buried.map((slot) => slot.id),
  };
}
