import type { Card } from './cards.js';
import { briefingFor } from './prompt.js';
import type { BluffView } from './view.js';

const seven: Card = { id: 'hearts-7', suit: 'hearts', rank: '7' };
const seven2: Card = { id: 'spades-7', suit: 'spades', rank: '7' };
const ace: Card = { id: 'clubs-A', suit: 'clubs', rank: 'A' };

function view(patch: Partial<BluffView>): BluffView {
  return {
    you: { id: 'ada', hand: [seven, seven2, ace] },
    players: [
      { id: 'ada', nickname: 'Ada', seat: 0, cardCount: 3 },
      { id: 'hal', nickname: 'Hal', seat: 1, cardCount: 4 },
    ],
    pileCount: 2,
    currentPlayerId: 'ada',
    phase: 'answer',
    claim: {
      playerId: 'hal',
      rank: '7',
      count: 2,
      cards: [
        { id: 'diamonds-7', card: null },
        { id: 'clubs-9', card: null },
      ],
    },
    suggestedRank: '7',
    reveal: null,
    winnerId: null,
    canPlay: true,
    canBluff: true,
    discarded: [],
    buried: [],
    ...patch,
  };
}

describe('briefingFor', () => {
  it('tells a leader to play the rank they hold most', () => {
    const briefing = briefingFor(
      view({
        phase: 'lead',
        claim: null,
        pileCount: 0,
      }),
    );

    expect(briefing.claim).toBeNull();
    expect(briefing.note).toContain('rank 7');
    expect(briefing.note).toContain('hearts-7');
    expect(briefing.note).toContain('clubs-A');
  });

  it('calls a claim that cannot exist', () => {
    const briefing = briefingFor(
      view({
        discarded: [
          { id: 'diamonds-7', suit: 'diamonds', rank: '7' },
          { id: 'clubs-7', suit: 'clubs', rank: '7' },
        ],
      }),
    );

    expect(briefing.claim?.impossible).toBe(true);
    expect(briefing.note).toContain('Call one card');
  });

  it('calls when the other player just went out', () => {
    const briefing = briefingFor(
      view({
        players: [
          { id: 'ada', nickname: 'Ada', seat: 0, cardCount: 3 },
          { id: 'hal', nickname: 'Hal', seat: 1, cardCount: 0 },
        ],
      }),
    );

    expect(briefing.claim?.emptied).toBe(true);
    expect(briefing.note).toContain('makes them win');
  });

  it('checks a multi-card claim when you hold none of that rank', () => {
    const briefing = briefingFor(
      view({
        you: { id: 'ada', hand: [ace] },
        claim: {
          playerId: 'hal',
          rank: 'K',
          count: 2,
          cards: [
            { id: 'hearts-K', card: null },
            { id: 'spades-4', card: null },
          ],
        },
        pileCount: 2,
      }),
    );

    expect(briefing.note).toContain('Check the bluff');
    expect(briefing.reply).toEqual({ action: 'bluff', cardId: 'hearts-K' });
  });

  it('bluffs with one card when a single claim sits on a large pile', () => {
    const briefing = briefingFor(
      view({
        you: {
          id: 'ada',
          hand: [
            ace,
            { id: 'hearts-4', suit: 'hearts', rank: '4' },
            { id: 'spades-4', suit: 'spades', rank: '4' },
            { id: 'clubs-2', suit: 'clubs', rank: '2' },
          ],
        },
        claim: {
          playerId: 'hal',
          rank: 'K',
          count: 1,
          cards: [{ id: 'diamonds-K', card: null }],
        },
        pileCount: 9,
      }),
    );

    expect(briefing.reply).toEqual({
      action: 'play',
      cardIds: ['clubs-A'],
      rank: 'K',
    });
  });

  it('plays the real set, not the whole hand', () => {
    const briefing = briefingFor(
      view({
        you: {
          id: 'ada',
          hand: [
            { id: 'hearts-K', suit: 'hearts', rank: 'K' },
            { id: 'spades-K', suit: 'spades', rank: 'K' },
            { id: 'clubs-2', suit: 'clubs', rank: '2' },
            { id: 'diamonds-4', suit: 'diamonds', rank: '4' },
            { id: 'hearts-9', suit: 'hearts', rank: '9' },
          ],
        },
        claim: {
          playerId: 'hal',
          rank: 'K',
          count: 1,
          cards: [{ id: 'clubs-K', card: null }],
        },
        pileCount: 6,
      }),
    );

    expect(briefing.reply).toEqual({
      action: 'play',
      cardIds: ['hearts-K', 'spades-K', 'clubs-2'],
      rank: 'K',
    });
  });
});
