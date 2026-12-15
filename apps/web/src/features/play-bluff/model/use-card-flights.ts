import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
  BluffTable,
  ClaimView,
  PileCard,
  PlayingCardData,
} from '@entities/bluff';
import { claimKey, type ShownPile } from './shown-pile.ts';

export type BoxRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Flight = {
  id: string;
  card: PlayingCardData | null;
  from: BoxRect;
  to: BoxRect;
  delay: number;
  scaleFrom: number;
  scaleTo: number;
};

export function bindNode(
  map: Map<string, HTMLElement>,
  id: string,
  node: HTMLElement | null,
) {
  if (node) {
    map.set(id, node);
  } else {
    map.delete(id);
  }
}

export function useCardFlights(
  table: BluffTable,
  pile: ShownPile | null,
  freshIds: readonly string[],
) {
  const [flights, setFlights] = useState<Flight[]>([]);
  const [hideSlots, setHideSlots] = useState<ReadonlySet<string>>(new Set());
  const [hideHand, setHideHand] = useState<ReadonlySet<string>>(new Set());
  const [pileCleared, setPileCleared] = useState(false);
  const seats = useRef(new Map<string, HTMLElement>());
  const hands = useRef(new Map<string, HTMLElement>());
  const slots = useRef(new Map<string, HTMLElement>());
  const handStripRef = useRef<HTMLDivElement | null>(null);
  const motion = useRef({
    ready: false,
    claimKey: null as string | null,
    revealKey: null as string | null,
    handRects: new Map<string, DOMRect>(),
    token: 0,
    landTimer: 0,
    takeTimer: 0,
  });

  useEffect(() => {
    const current = motion.current;

    return () => {
      window.clearTimeout(current.landTimer);
      window.clearTimeout(current.takeTimer);
    };
  }, []);

  useLayoutEffect(() => {
    const claimKeyNow = table.claim ? claimKey(table.claim) : null;
    const reveal = table.reveal;
    const revealKeyNow = reveal
      ? `${reveal.card.id}:${reveal.callerId}:${reveal.matched}`
      : null;
    const memory = motion.current;

    if (!memory.ready) {
      memory.ready = true;
      memory.claimKey = claimKeyNow;
      memory.revealKey = revealKeyNow;
      memory.handRects = measureElements(hands.current);
      return;
    }

    if (claimKeyNow && claimKeyNow !== memory.claimKey && table.claim) {
      window.clearTimeout(memory.takeTimer);
      setPileCleared(false);
      setHideHand(new Set());
      settleFlights(
        memory,
        launchPlay(
          table.claim,
          table.you.id,
          memory.handRects,
          seats.current,
          slots.current,
        ),
        new Set(table.claim.cards.map((slot) => slot.id)),
        setFlights,
        setHideSlots,
        setHideHand,
      );
    }

    if (
      reveal &&
      revealKeyNow &&
      revealKeyNow !== memory.revealKey &&
      pile &&
      pile.claim.cards.length > 0
    ) {
      const takerId = reveal.matched ? reveal.takerId : reveal.previousPlayerId;
      const claimAtCall = claimKeyNow;
      const incoming =
        takerId === table.you.id && !prefersReducedMotion() ? freshIds : [];

      if (incoming.length > 0) {
        setHideHand(new Set(incoming));
      }

      const takenCards = [...pile.claim.cards, ...pile.buried];
      const turnedId = pile.turnedId;
      const face = pile.face;
      window.clearTimeout(memory.takeTimer);
      memory.takeTimer = window.setTimeout(
        () => {
          if (motion.current.claimKey !== claimAtCall) {
            setHideHand(new Set());
            return;
          }

          const launched = launchTake(
            takenCards,
            turnedId,
            face,
            takerId,
            table.you.id,
            seats.current,
            slots.current,
            handStripRef.current,
          );

          if (launched.length === 0) {
            setPileCleared(true);
            setHideHand(new Set());
            return;
          }

          setPileCleared(true);
          settleFlights(
            motion.current,
            launched,
            new Set(),
            setFlights,
            setHideSlots,
            setHideHand,
          );
        },
        prefersReducedMotion() ? 0 : 680,
      );
    }

    memory.claimKey = claimKeyNow;
    memory.revealKey = revealKeyNow;
    memory.handRects = measureElements(hands.current);
  }, [freshIds, pile, table]);

  return {
    flights,
    hideSlots,
    hideHand,
    pileCleared,
    seats,
    hands,
    slots,
    handStripRef,
  };
}

function settleFlights(
  memory: { token: number; landTimer: number },
  launched: Flight[],
  hidden: ReadonlySet<string>,
  setFlights: (flights: Flight[]) => void,
  setHideSlots: (ids: ReadonlySet<string>) => void,
  setHideHand: (ids: ReadonlySet<string>) => void,
) {
  memory.token += 1;
  const token = memory.token;
  window.clearTimeout(memory.landTimer);

  if (launched.length === 0) {
    setFlights([]);
    setHideSlots(new Set());
    return;
  }

  setFlights(launched);
  setHideSlots(hidden);
  memory.landTimer = window.setTimeout(() => {
    if (memory.token !== token) {
      return;
    }

    setFlights([]);
    setHideSlots(new Set());
    setHideHand(new Set());
  }, flightDuration(launched));
}

function launchPlay(
  claim: ClaimView,
  youId: string,
  handRects: ReadonlyMap<string, DOMRect>,
  seats: ReadonlyMap<string, HTMLElement>,
  slots: ReadonlyMap<string, HTMLElement>,
): Flight[] {
  if (prefersReducedMotion()) {
    return [];
  }

  const seat = seats.get(claim.playerId)?.getBoundingClientRect();

  return claim.cards.flatMap((slot, index) => {
    const to = slots.get(slot.id)?.getBoundingClientRect();

    if (!to || to.width < 8) {
      return [];
    }

    const hand = handRects.get(slot.id);
    const from =
      claim.playerId === youId && hand && hand.width > 8
        ? boxOf(hand)
        : seat
          ? cardRect(seat, to.width * 0.7, to.height * 0.7)
          : null;

    if (!from) {
      return [];
    }

    return [
      {
        id: `play-${slot.id}`,
        card: slot.card,
        from,
        to: boxOf(to),
        delay: index * 55,
        scaleFrom: Math.min(1, from.width / to.width),
        scaleTo: 1,
      },
    ];
  });
}

function launchTake(
  cards: readonly PileCard[],
  faceId: string | null,
  face: PlayingCardData | null,
  takerId: string,
  youId: string,
  seats: ReadonlyMap<string, HTMLElement>,
  slots: ReadonlyMap<string, HTMLElement>,
  handStrip: HTMLElement | null,
): Flight[] {
  if (prefersReducedMotion()) {
    return [];
  }

  const destEl = takerId === youId ? handStrip : seats.get(takerId);
  const dest = destEl?.getBoundingClientRect();

  if (!dest || dest.width < 8) {
    return [];
  }

  const target = cardRect(dest, 70, 98);

  return cards.flatMap((slot, index) => {
    const from = slots.get(slot.id)?.getBoundingClientRect();

    if (!from || from.width < 8) {
      return [];
    }

    return [
      {
        id: `take-${slot.id}-${index}`,
        card: slot.id === faceId ? face : slot.card,
        from: boxOf(from),
        to: target,
        delay: Math.min(index, 10) * 36,
        scaleFrom: 1,
        scaleTo: 0.42,
      },
    ];
  });
}

function measureElements(
  nodes: ReadonlyMap<string, HTMLElement>,
): Map<string, DOMRect> {
  const rects = new Map<string, DOMRect>();

  for (const [id, node] of nodes) {
    rects.set(id, node.getBoundingClientRect());
  }

  return rects;
}

function boxOf(rect: DOMRect): BoxRect {
  return { x: rect.left, y: rect.top, width: rect.width, height: rect.height };
}

function cardRect(anchor: DOMRect, width: number, height: number): BoxRect {
  return {
    x: anchor.left + anchor.width / 2 - width / 2,
    y: anchor.top + anchor.height / 2 - height / 2,
    width,
    height,
  };
}

function flightDuration(flights: readonly Flight[]): number {
  const delay = flights.reduce((max, flight) => Math.max(max, flight.delay), 0);

  return 680 + delay;
}

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
