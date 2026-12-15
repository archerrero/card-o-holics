import type { CatalogGame } from './game.ts';

export const gameCatalog: readonly CatalogGame[] = [
  {
    id: 'bluff',
    title: 'Bluff',
    blurb: 'Play up to five cards face down. Name a rank, or call the top card.',
    playersLabel: '2–6 players',
    minPlayers: 2,
    maxPlayers: 6,
    playable: true,
    rules: [
      {
        heading: 'Deal',
        lines: [
          'One deck is dealt out as evenly as it goes.',
          'Four of a kind from 2 through king are set aside as soon as they land in a hand. Aces stay.',
        ],
      },
      {
        heading: 'Play',
        lines: [
          'Play one to five cards face down.',
          'The leader names a rank from 2 through king that is not already discarded. Later plays keep that rank until someone calls.',
          'Aces can be played on any rank. A called ace misses.',
        ],
      },
      {
        heading: 'Call',
        lines: [
          'On your turn, turn one card from the play just made.',
          'A match sends the pile to you, and the next player leads.',
          'Any other card sends the pile back, and you lead.',
          'Four of a kind from 2 through king are set aside from the hand that picks the pile up.',
        ],
      },
      {
        heading: 'Winning',
        lines: [
          'Empty your hand to win.',
          'Playing on top of a last play ends the hand for that player.',
          'Calling a match on those last cards ends it for them too.',
          'Calling a miss gives the pile back, and the hand goes on.',
          'A pile that clears a hand, after four of a kind are set aside, wins as well.',
        ],
      },
    ],
  },
  {
    id: 'books',
    title: 'Books',
    blurb: 'Ask for a rank, guess how many, then name the suits.',
    playersLabel: '2–6 players',
    minPlayers: 2,
    maxPlayers: 6,
    playable: true,
    beta: true,
    rules: [
      {
        heading: 'Deal',
        lines: [
          'The host chooses how many cards each player is dealt. The default is 4.',
          'The rest of the deck stays face down.',
        ],
      },
      {
        heading: 'Ask',
        lines: [
          'Ask another player for a rank you already hold.',
          'If they have none, you draw one card and the turn passes.',
          'If they have any, guess how many. A wrong number draws one card and the turn passes.',
          'If the number is right, name those suits. One wrong suit draws one card and the turn passes.',
          'Name the suits exactly and those cards come to you. You ask again.',
        ],
      },
      {
        heading: 'Books',
        lines: [
          'Four of one rank leave your hand as soon as you hold them.',
          'Every seat shows how many books that player has, and which ranks.',
        ],
      },
      {
        heading: 'Winning',
        lines: [
          'The hand ends when a hand is empty, or when you must draw and the deck is empty.',
          'Most books wins.',
        ],
      },
    ],
  },
  {
    id: 'spades',
    title: 'Spades',
    blurb: 'Partnership trick-taking. Bid, then take books.',
    playersLabel: '4 players',
    minPlayers: 4,
    maxPlayers: 4,
    playable: true,
    beta: true,
    rules: [
      {
        heading: 'Partners',
        lines: [
          'Four players, partners sitting across.',
          'Each hand is 13 cards.',
        ],
      },
      {
        heading: 'Bid',
        lines: [
          'Each player bids the tricks they will take. Partners’ bids add up.',
          'Nil is a bid of no tricks.',
        ],
      },
      {
        heading: 'Play',
        lines: [
          'Spades are trump. Spades cannot be led until a spade has been played, unless a hand is only spades.',
          'Follow suit. The highest trump takes the trick, otherwise the highest card of the suit led.',
        ],
      },
      {
        heading: 'Score',
        lines: [
          'A made bid scores 10 a trick. Each extra trick is a bag, and 10 bags cost 100.',
          'A missed bid loses 10 a trick. Nil scores 100, or loses 100 if that player takes a trick.',
          'First side to 500 wins.',
        ],
      },
    ],
  },
  {
    id: 'hearts',
    title: 'Hearts',
    blurb: 'Dump the queen of spades and dodge points.',
    playersLabel: '4 players',
    minPlayers: 4,
    maxPlayers: 4,
    playable: true,
    beta: true,
    rules: [
      {
        heading: 'Points',
        lines: [
          'Each heart scores 1. The queen of spades scores 13.',
          'Lowest score wins. The game ends when someone reaches 100.',
        ],
      },
      {
        heading: 'Pass',
        lines: [
          'Pass three cards before the hand. The direction changes each deal: left, right, across, then hold.',
        ],
      },
      {
        heading: 'Play',
        lines: [
          'The two of clubs leads.',
          'Follow suit. The highest card of the suit led takes the trick.',
          'The first trick cannot take a heart or the queen of spades unless a hand has nothing else.',
          'Hearts cannot be led until a heart has been played, unless a hand is only hearts.',
          'Take every heart and the queen of spades to shoot the moon. Everyone else scores 26.',
        ],
      },
    ],
  },
  {
    id: 'president',
    title: 'President',
    blurb: 'Shed your cards. The loser deals next.',
    playersLabel: '4–6 players',
    minPlayers: 4,
    maxPlayers: 6,
    playable: true,
    beta: true,
    rules: [
      {
        heading: 'Deal',
        lines: ['The deck is dealt as evenly as it goes.'],
      },
      {
        heading: 'Play',
        lines: [
          'Play one card, or several of the same rank, equal to the count just played and equal or higher in rank. 2 is high.',
          'Pass when you sit out. When everyone else passes, the last player to play starts any rank.',
        ],
      },
      {
        heading: 'Out',
        lines: [
          'First to shed every card wins the hand.',
          'The last player still holding cards deals the next hand.',
        ],
      },
    ],
  },
  {
    id: 'oh-hell',
    title: 'Oh Hell',
    blurb: 'Bid the exact number of tricks.',
    playersLabel: '3–7 players',
    minPlayers: 3,
    maxPlayers: 7,
    beta: true,
    rules: [
      {
        heading: 'Hands',
        lines: [
          'The first hand is one card. Each later hand deals one more, up to what the deck allows, then back down to one.',
          'Each hand has one trump suit.',
        ],
      },
      {
        heading: 'Bid',
        lines: [
          'Bid the exact number of tricks you will take. The bids can sum to any total.',
        ],
      },
      {
        heading: 'Score',
        lines: [
          'Follow suit. Trump beats the suit led.',
          'An exact bid scores 10 plus the tricks you bid. Any other result scores 0.',
          'Highest score after the last hand wins.',
        ],
      },
    ],
  },
  {
    id: 'crazy-eights',
    title: 'Crazy Eights',
    blurb: 'Match suit or rank and empty your hand.',
    playersLabel: '2–6 players',
    minPlayers: 2,
    maxPlayers: 6,
    beta: true,
    rules: [
      {
        heading: 'Deal',
        lines: [
          'Deal seven cards with two players, five with more. The rest is the stock.',
          'Turn one card to start the discard pile.',
        ],
      },
      {
        heading: 'Play',
        lines: [
          'Match the suit or rank on top of the pile.',
          'An eight can be played on anything. Name the suit that follows.',
          'Draw one card from the stock when you have no play. Play it if it fits.',
        ],
      },
      {
        heading: 'Out',
        lines: [
          'First to empty a hand wins.',
          'Cards left in other hands score: an eight is 50, a face card 10, an ace 1, and a number card its rank.',
        ],
      },
    ],
  },
  {
    id: 'rummy',
    title: 'Rummy',
    blurb: 'Build sets and runs.',
    playersLabel: '2–6 players',
    minPlayers: 2,
    maxPlayers: 6,
    beta: true,
    rules: [
      {
        heading: 'Deal',
        lines: [
          'Deal ten cards with two players, seven with more.',
          'Turn one card to start the discard pile. The rest is the stock.',
        ],
      },
      {
        heading: 'Melds',
        lines: [
          'Draw the top of the stock or the top discard, then discard one card.',
          'Lay down a set of three or four of one rank, or a run of three or more in one suit.',
          'Add cards onto sets and runs already on the table.',
        ],
      },
      {
        heading: 'Out',
        lines: [
          'Go out by melding the rest of your hand and discarding.',
          'Other players score the cards left in hand: a face card is 10, an ace 1, and a number card its rank.',
        ],
      },
    ],
  },
];

export function playersFor(gameId: string): { min: number; max: number } {
  const game = gameCatalog.find((item) => item.id === gameId);

  return {
    min: game?.minPlayers ?? 2,
    max: game?.maxPlayers ?? 6,
  };
}

export function gameTitle(gameId: string): string {
  return gameCatalog.find((item) => item.id === gameId)?.title ?? 'Table';
}

export function gameIsBeta(gameId: string): boolean {
  return gameCatalog.find((item) => item.id === gameId)?.beta === true;
}
