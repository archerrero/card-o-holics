import type { Card } from '../bluff/cards.js';
import {
  callBluff,
  legalFallback,
  play,
  type Match,
} from '../bluff/match.js';
import type { BluffView } from '../bluff/view.js';
import { botMove } from './bluff-bots.js';

const seven: Card = { id: 'hearts-7', suit: 'hearts', rank: '7' };
const ace: Card = { id: 'spades-A', suit: 'spades', rank: 'A' };
const nine: Card = { id: 'clubs-9', suit: 'clubs', rank: '9' };

function table(hand: Card[], phase: Match['phase']): Match {
  return {
    players: [
      { id: 'ada', nickname: 'Ada', seat: 0, hand },
      { id: 'hal', nickname: 'Hal', seat: 1, hand: [nine] },
    ],
    currentPlayerId: 'ada',
    pile: [],
    phase,
    suggestedRank: '2',
    lastReveal: null,
    discarded: [],
  };
}

const view: BluffView = {
  you: { id: 'ada', hand: [seven] },
  players: [],
  pileCount: 0,
  currentPlayerId: 'ada',
  phase: 'lead',
  claim: null,
  suggestedRank: '2',
  reveal: null,
  winnerId: null,
  canPlay: true,
  canBluff: false,
  discarded: [],
  buried: [],
};

describe('legalFallback', () => {
  it('plays one honest card when leading', () => {
    const match = table([seven, ace], { kind: 'lead' });
    const move = legalFallback(match, 'ada');

    expect(move).toEqual({
      action: 'play',
      cardIds: ['hearts-7'],
      rank: '7',
    });

    if (move?.action !== 'play') {
      return;
    }

    expect(play(match, 'ada', move.cardIds, move.rank).ok).toBe(true);
  });

  it('plays an ace as the suggested rank', () => {
    const match = table([ace], { kind: 'lead' });
    const move = legalFallback(match, 'ada');

    expect(move).toEqual({
      action: 'play',
      cardIds: ['spades-A'],
      rank: '2',
    });
  });

  it('calls the first claim card when the hand is empty', () => {
    const match = table([], {
      kind: 'answer',
      play: { playerId: 'hal', rank: '9', cards: [nine] },
    });
    const move = legalFallback(match, 'ada');

    expect(move).toEqual({ action: 'bluff', cardId: 'clubs-9' });

    if (move?.action !== 'bluff') {
      return;
    }

    expect(callBluff(match, 'ada', move.cardId).ok).toBe(true);
  });
});

describe('botMove', () => {
  it('checks a hand that was played out in one turn', () => {
    const dumped: BluffView = {
      ...view,
      you: { id: 'ada', hand: [seven, ace] },
      players: [
        { id: 'ada', nickname: 'Ada', seat: 0, cardCount: 2 },
        { id: 'hal', nickname: 'Hal', seat: 1, cardCount: 0 },
      ],
      phase: 'answer',
      pileCount: 5,
      canBluff: true,
      claim: {
        playerId: 'hal',
        rank: '9',
        count: 5,
        cards: [
          { id: 'clubs-9', card: null },
          { id: 'diamonds-2', card: null },
          { id: 'hearts-4', card: null },
          { id: 'spades-K', card: null },
          { id: 'clubs-Q', card: null },
        ],
      },
    };

    expect(botMove(dumped)).toEqual({ action: 'bluff', cardId: 'clubs-9' });
  });
});
