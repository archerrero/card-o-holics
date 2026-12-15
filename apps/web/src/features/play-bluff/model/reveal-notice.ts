import {
  cardName,
  seatName,
  type RevealView,
  type SeatView,
} from '@entities/bluff';

export type RevealNews = {
  id: string;
  message: string;
};

export function revealIdentity(reveal: RevealView): string {
  return `${reveal.card.id}:${reveal.callerId}:${reveal.takerId}:${reveal.matched}`;
}

export function revealNews(
  players: readonly SeatView[],
  youId: string,
  reveal: RevealView,
): RevealNews {
  return {
    id: revealIdentity(reveal),
    message: revealNotice(players, youId, reveal),
  };
}

export function revealNotice(
  players: readonly SeatView[],
  youId: string,
  reveal: RevealView,
): string {
  const caller = person(players, reveal.callerId, youId);
  const takerId = reveal.matched ? reveal.takerId : reveal.previousPlayerId;
  const taker = person(players, takerId, youId);
  const card = `The ${cardName(reveal.card)}`;
  const takes = taker === 'you' ? 'you take the pile.' : `${taker} takes the pile.`;

  if (reveal.matched) {
    const called =
      caller === 'you'
        ? 'You called bluff and lost it.'
        : `${caller} called bluff and lost it.`;

    return `${called} ${card} matched, so ${takes}`;
  }

  const called =
    caller === 'you' ? 'You caught the bluff.' : `${caller} caught the bluff.`;

  return `${called} ${card} was a lie, so ${takes}`;
}

function person(
  players: readonly SeatView[],
  playerId: string,
  youId: string,
): string {
  if (playerId === youId) {
    return 'you';
  }

  return seatName(players, playerId);
}
