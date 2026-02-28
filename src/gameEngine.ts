import { Card, Rank, Suit, Hand, HandType } from './types';

export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  const suits = [Suit.Spade, Suit.Heart, Suit.Club, Suit.Diamond];
  const ranks = [
    { r: Rank.Three, l: '3' },
    { r: Rank.Four, l: '4' },
    { r: Rank.Five, l: '5' },
    { r: Rank.Six, l: '6' },
    { r: Rank.Seven, l: '7' },
    { r: Rank.Eight, l: '8' },
    { r: Rank.Nine, l: '9' },
    { r: Rank.Ten, l: '10' },
    { r: Rank.Jack, l: 'J' },
    { r: Rank.Queen, l: 'Q' },
    { r: Rank.King, l: 'K' },
    { r: Rank.Ace, l: 'A' },
    { r: Rank.Two, l: '2' },
  ];

  suits.forEach(suit => {
    ranks.forEach(rank => {
      deck.push({
        id: `${suit}-${rank.l}`,
        suit,
        rank: rank.r,
        label: rank.l
      });
    });
  });

  deck.push({ id: 'BJoker', suit: Suit.Joker, rank: Rank.BlackJoker, label: '小王' });
  deck.push({ id: 'RJoker', suit: Suit.Joker, rank: Rank.RedJoker, label: '大王' });

  return deck;
};

export const shuffle = (deck: Card[]): Card[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};

export const sortCards = (cards: Card[]): Card[] => {
  return [...cards].sort((a, b) => b.rank - a.rank || a.suit.localeCompare(b.suit));
};

export const analyzeHand = (cards: Card[]): Hand => {
  const sorted = [...cards].sort((a, b) => a.rank - b.rank);
  const len = sorted.length;
  const counts: Record<number, number> = {};
  sorted.forEach(c => counts[c.rank] = (counts[c.rank] || 0) + 1);
  const uniqueRanks = Object.keys(counts).map(Number).sort((a, b) => a - b);

  // Rocket
  if (len === 2 && sorted[0].rank === Rank.BlackJoker && sorted[1].rank === Rank.RedJoker) {
    return { type: HandType.Rocket, cards: sorted, mainRank: Rank.RedJoker, length: 2 };
  }

  // Bomb
  if (len === 4 && uniqueRanks.length === 1) {
    return { type: HandType.Bomb, cards: sorted, mainRank: uniqueRanks[0], length: 4 };
  }

  // Single
  if (len === 1) {
    return { type: HandType.Single, cards: sorted, mainRank: sorted[0].rank, length: 1 };
  }

  // Pair
  if (len === 2 && uniqueRanks.length === 1) {
    return { type: HandType.Pair, cards: sorted, mainRank: uniqueRanks[0], length: 2 };
  }

  // Triple
  if (len === 3 && uniqueRanks.length === 1) {
    return { type: HandType.Triple, cards: sorted, mainRank: uniqueRanks[0], length: 3 };
  }

  // Triple with one
  if (len === 4 && uniqueRanks.length === 2) {
    const tripleRank = uniqueRanks.find(r => counts[r] === 3);
    if (tripleRank) return { type: HandType.TripleWithOne, cards: sorted, mainRank: tripleRank, length: 4 };
  }

  // Triple with pair
  if (len === 5 && uniqueRanks.length === 2) {
    const tripleRank = uniqueRanks.find(r => counts[r] === 3);
    const pairRank = uniqueRanks.find(r => counts[r] === 2);
    if (tripleRank && pairRank) return { type: HandType.TripleWithTwo, cards: sorted, mainRank: tripleRank, length: 5 };
  }

  // Straight
  if (len >= 5 && uniqueRanks.length === len && sorted[len - 1].rank < Rank.Two) {
    let isStraight = true;
    for (let i = 0; i < len - 1; i++) {
      if (sorted[i + 1].rank !== sorted[i].rank + 1) {
        isStraight = false;
        break;
      }
    }
    if (isStraight) return { type: HandType.Straight, cards: sorted, mainRank: sorted[0].rank, length: len };
  }

  // Double Straight (Pairs)
  if (len >= 6 && len % 2 === 0 && uniqueRanks.length === len / 2 && sorted[len - 1].rank < Rank.Two) {
    let isDoubleStraight = true;
    for (let i = 0; i < uniqueRanks.length - 1; i++) {
      if (uniqueRanks[i + 1] !== uniqueRanks[i] + 1 || counts[uniqueRanks[i]] !== 2) {
        isDoubleStraight = false;
        break;
      }
    }
    if (isDoubleStraight && counts[uniqueRanks[uniqueRanks.length - 1]] === 2) {
      return { type: HandType.DoubleStraight, cards: sorted, mainRank: uniqueRanks[0], length: len };
    }
  }

  // Triple Straight (Airplane)
  if (len >= 6 && len % 3 === 0 && uniqueRanks.length === len / 3 && sorted[len - 1].rank < Rank.Two) {
    let isTripleStraight = true;
    for (let i = 0; i < uniqueRanks.length - 1; i++) {
      if (uniqueRanks[i + 1] !== uniqueRanks[i] + 1 || counts[uniqueRanks[i]] !== 3) {
        isTripleStraight = false;
        break;
      }
    }
    if (isTripleStraight && counts[uniqueRanks[uniqueRanks.length - 1]] === 3) {
      return { type: HandType.TripleStraight, cards: sorted, mainRank: uniqueRanks[0], length: len };
    }
  }

  // Airplane with wings (Single)
  if (len >= 8 && len % 4 === 0) {
    const triples = uniqueRanks.filter(r => counts[r] === 3).sort((a, b) => a - b);
    if (triples.length >= len / 4) {
      // Find consecutive triples
      for (let i = 0; i <= triples.length - (len / 4); i++) {
        let consecutive = true;
        for (let j = 0; j < (len / 4) - 1; j++) {
          if (triples[i + j + 1] !== triples[i + j] + 1 || triples[i + j + 1] >= Rank.Two) {
            consecutive = false;
            break;
          }
        }
        if (consecutive) return { type: HandType.TripleStraightWithOne, cards: sorted, mainRank: triples[i], length: len };
      }
    }
  }

  // Airplane with wings (Pair)
  if (len >= 10 && len % 5 === 0) {
    const triples = uniqueRanks.filter(r => counts[r] === 3).sort((a, b) => a - b);
    const pairs = uniqueRanks.filter(r => counts[r] === 2);
    if (triples.length >= len / 5 && pairs.length === len / 5) {
      for (let i = 0; i <= triples.length - (len / 5); i++) {
        let consecutive = true;
        for (let j = 0; j < (len / 5) - 1; j++) {
          if (triples[i + j + 1] !== triples[i + j] + 1 || triples[i + j + 1] >= Rank.Two) {
            consecutive = false;
            break;
          }
        }
        if (consecutive) return { type: HandType.TripleStraightWithTwo, cards: sorted, mainRank: triples[i], length: len };
      }
    }
  }

  // Quad with two
  if (len === 6 && uniqueRanks.length <= 3) {
    const quadRank = uniqueRanks.find(r => counts[r] === 4);
    if (quadRank) return { type: HandType.QuadWithTwo, cards: sorted, mainRank: quadRank, length: 6 };
  }
  if (len === 8 && uniqueRanks.length <= 3) {
    const quadRank = uniqueRanks.find(r => counts[r] === 4);
    const pairs = uniqueRanks.filter(r => counts[r] === 2);
    if (quadRank && pairs.length === 2) return { type: HandType.QuadWithTwo, cards: sorted, mainRank: quadRank, length: 8 };
  }

  return { type: HandType.None, cards: [], mainRank: 0, length: 0 };
};

export const canBeat = (newHand: Hand, prevHand: Hand | null): boolean => {
  if (!prevHand || prevHand.type === HandType.None) return newHand.type !== HandType.None;
  if (newHand.type === HandType.None) return false;

  // Rocket beats everything
  if (newHand.type === HandType.Rocket) return true;
  if (prevHand.type === HandType.Rocket) return false;

  // Bomb beats non-bomb/rocket
  if (newHand.type === HandType.Bomb && prevHand.type !== HandType.Bomb) return true;

  // Same type comparison
  if (newHand.type === prevHand.type) {
    if (newHand.length !== prevHand.length) return false;
    return newHand.mainRank > prevHand.mainRank;
  }

  return false;
};
