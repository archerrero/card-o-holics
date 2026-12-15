import { claimName, playedFor, seatName, type BluffTable } from '@entities/bluff';
import { revealNotice } from './reveal-notice.ts';
import type { ShownPile } from './shown-pile.ts';

export function tablePrompt(table: BluffTable): string {
  if (table.phase === 'finished') {
    const winner = table.winnerId
      ? seatName(table.players, table.winnerId)
      : 'Someone';

    return `${winner} is out.`;
  }

  const current = seatName(table.players, table.currentPlayerId);

  if (table.currentPlayerId !== table.you.id) {
    return `Waiting for ${current}.`;
  }

  if (table.claim) {
    return `${playedFor(table.players, table.claim)}. Play on top as ${claimName(table.claim.rank)}, or call BLUFF and choose a card.`;
  }

  return 'Your lead. Choose 1 to 5 cards, then play.';
}

export function pileStatus(
  table: BluffTable,
  pile: ShownPile,
  picking: boolean,
): string {
  if (picking) {
    return 'Choose a card. Nothing turns over until you pick one.';
  }

  if (table.reveal) {
    return revealNotice(table.players, table.you.id, table.reveal);
  }

  if (pile.turnedId) {
    return 'Turning it over…';
  }

  return 'Laid out in the order they were played.';
}

export function draftHint(table: BluffTable, selectedCount: number): string {
  if (table.claim) {
    return selectedCount > 0
      ? `These continue as ${claimName(table.claim.rank)}. Drag or shuffle to reorder. The last card is the top, then play.`
      : `Play 1 to 5 cards. They continue as ${claimName(table.claim.rank)}.`;
  }

  return selectedCount > 0
    ? 'Drag or shuffle to reorder. The last card is the top. Then play.'
    : 'Choose 1 to 5 cards, then play.';
}
