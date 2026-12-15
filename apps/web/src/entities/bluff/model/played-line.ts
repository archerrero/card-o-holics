import { claimPhrase, seatName } from './table.ts';
import type { ClaimView, SeatView } from './table.ts';

export function playedFor(
  players: readonly SeatView[],
  claim: ClaimView,
): string {
  return `${seatName(players, claim.playerId)} played ${claimPhrase(claim.count, claim.rank)} for ${nextPlayerName(players, claim.playerId)}`;
}

export function nextPlayerName(
  players: readonly SeatView[],
  playerId: string,
): string {
  const index = players.findIndex((player) => player.id === playerId);
  const next = players[(index + 1) % players.length];

  return next?.nickname ?? 'the next player';
}
