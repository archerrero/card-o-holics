import { isClaimRank, type Card, type ClaimRank } from './cards.js';
import type { BluffView } from './view.js';

const copiesInDeck = 4;

export const BLUFF_PROMPT = [
  'You are a sharp Bluff player. You bluff, you check other players, and you do not dump your hand.',
  'Return briefing.reply and nothing else. Copy that JSON exactly. Do not add cards. Do not play a different action.',
  'A play is {"action":"play","cardIds":["id"],"rank":"7"}. rank is 2, 3, 4, 5, 6, 7, 8, 9, 10, J, Q, or K. Never announce A or a rank already set aside. Aces may sit inside a play of another rank.',
  'A check is {"action":"bluff","cardId":"id"}. That turns one card from the last play. A match gives you the pile. Any other card, including an ace, gives the pile back and you lead.',
  'Honest plays are the cards you really hold of that rank, sometimes with one ace hidden in them. A lie is exactly one card. Checking is how you catch a fat claim. If they just emptied their hand, you must check, because playing on top makes them win.',
  'If error is set, the last reply was illegal. Still return one play or one check, using only ids from the hand or the claim.',
].join(' ');

export type BluffReply =
  | { action: 'play'; cardIds: string[]; rank: string }
  | { action: 'bluff'; cardId: string };

export type BluffBriefing = {
  note: string;
  reply: BluffReply;
  pileSize: number;
  yourCards: number;
  aces: number;
  claim: {
    player: string;
    rank: ClaimRank;
    count: number;
    cardIds: string[];
    youHold: number;
    setAside: number;
    stillOut: number;
    theirCardsLeft: number;
    impossible: boolean;
    emptied: boolean;
  } | null;
};

export function briefingFor(view: BluffView): BluffBriefing {
  const aces = view.you.hand.filter((card) => card.rank === 'A').length;
  const claim = view.claim;
  const claimBrief =
    claim === null
      ? null
      : claimBriefing(
          view,
          claim.rank,
          claim.count,
          claim.cards.map((card) => card.id),
          claim.playerId,
        );
  const chosen = choose(view, claimBrief);

  return {
    note: chosen.note,
    reply: chosen.reply,
    pileSize: view.pileCount,
    yourCards: view.you.hand.length,
    aces,
    claim: claimBrief,
  };
}

function claimBriefing(
  view: BluffView,
  rank: ClaimRank,
  count: number,
  cardIds: string[],
  playerId: string,
): NonNullable<BluffBriefing['claim']> {
  const youHold = view.you.hand.filter((card) => card.rank === rank).length;
  const setAside = view.discarded.filter((card) => card.rank === rank).length;
  const stillOut = copiesInDeck - youHold - setAside;
  const player = view.players.find((seat) => seat.id === playerId);

  return {
    player: player?.nickname ?? 'The last player',
    rank,
    count,
    cardIds,
    youHold,
    setAside,
    stillOut,
    theirCardsLeft: player?.cardCount ?? 0,
    impossible: count > stillOut,
    emptied: (player?.cardCount ?? 0) === 0,
  };
}

function choose(
  view: BluffView,
  claim: BluffBriefing['claim'],
): { note: string; reply: BluffReply } {
  if (view.phase === 'lead' || claim === null) {
    return lead(view);
  }

  const turned = claim.cardIds[0];

  if (!turned) {
    return lead(view);
  }

  const yours = view.you.hand.filter((card) => card.rank === claim.rank);
  const caughtLast = view.reveal !== null && !view.reveal.matched;

  if (claim.emptied || claim.impossible || claim.count >= 2) {
    const why = claim.emptied
      ? `${claim.player} played their last cards as rank ${claim.rank}. Playing on top makes them win.`
      : `${claim.player} claimed ${claim.count} of rank ${claim.rank}.`;

    return check(turned, `Check the bluff. ${why} Call one card (${turned}).`);
  }

  if (yours.length === 0) {
    const believableSingle =
      claim.count === 1 &&
      view.pileCount > 3 &&
      claim.stillOut >= 3 &&
      !caughtLast;
    const lie = disguise(view.you.hand, claim.rank);

    if (believableSingle && lie) {
      return play(
        [lie.id],
        claim.rank,
        `${claim.player} claimed one ${claim.rank} and the pile already has ${view.pileCount} cards. A check would hand you that pile. Bluff with exactly one card (${lie.id}) as rank ${claim.rank}. Do not add another card.`,
      );
    }

    return check(
      turned,
      `Check the bluff. ${claim.player} claimed ${claim.count} of rank ${claim.rank} and you hold none. Call one card (${turned}).`,
    );
  }

  const ids = yours.slice(0, 4).map((card) => card.id);
  const ace = disguise(view.you.hand, claim.rank);

  if (ace && ids.length > 0 && ids.length <= 2) {
    ids.push(ace.id);
  }

  return play(
    ids,
    claim.rank,
    `You hold rank ${claim.rank}. Play these ${ids.length} cards and name that rank (${ids.join(', ')}). Do not play the rest of your hand.`,
  );
}

function lead(view: BluffView): { note: string; reply: BluffReply } {
  const groups = new Map<ClaimRank, string[]>();

  for (const card of view.you.hand) {
    if (!isClaimRank(card.rank)) {
      continue;
    }

    const ids = groups.get(card.rank) ?? [];
    ids.push(card.id);
    groups.set(card.rank, ids);
  }

  let best: { rank: ClaimRank; ids: string[] } | null = null;

  for (const [rank, ids] of groups) {
    if (!best || ids.length > best.ids.length) {
      best = { rank, ids: [...ids] };
    }
  }

  if (!best) {
    const ace = view.you.hand.find((card) => card.rank === 'A');
    const card = ace ?? view.you.hand[0];

    if (!card) {
      return play(
        [],
        view.suggestedRank,
        'You lead. Play one card from your hand and name a rank from 2 to king.',
      );
    }

    return play(
      [card.id],
      view.suggestedRank,
      `You lead and only have aces. Play ${card.id} and name rank ${view.suggestedRank}. Do not announce an ace.`,
    );
  }

  const ids = best.ids.slice(0, 4);
  const ace = disguise(view.you.hand, best.rank);

  if (ace && ids.length < 4) {
    ids.push(ace.id);
  }

  return play(
    ids,
    best.rank,
    `You lead. Play these ${ids.length} cards as rank ${best.rank} (${ids.join(', ')}). Hide an ace in the play when one is listed. Do not play any other card.`,
  );
}

function disguise(hand: readonly Card[], rank: ClaimRank): Card | undefined {
  return (
    hand.find((card) => card.rank === 'A') ??
    hand.find((card) => isClaimRank(card.rank) && card.rank !== rank)
  );
}

function play(
  cardIds: string[],
  rank: string,
  note: string,
): { note: string; reply: BluffReply } {
  return { note, reply: { action: 'play', cardIds, rank } };
}

function check(
  cardId: string,
  note: string,
): { note: string; reply: BluffReply } {
  return { note, reply: { action: 'bluff', cardId } };
}
