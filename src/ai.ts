import { Card, Hand, HandType, Player, Rank } from './types';
import { analyzeHand, canBeat, sortCards } from './gameEngine';

export const aiBid = (cards: Card[]): number => {
  const bombCount = cards.filter((c, i, a) => a.filter(x => x.rank === c.rank).length === 4).length / 4;
  const hasRocket = cards.some(c => c.rank === Rank.BlackJoker) && cards.some(c => c.rank === Rank.RedJoker);
  const twoCount = cards.filter(c => c.rank === Rank.Two).length;

  let score = 0;
  if (hasRocket) score += 2;
  score += bombCount * 1.5;
  score += twoCount * 0.5;

  if (score >= 3) return 3;
  if (score >= 2) return 2;
  if (score >= 1) return 1;
  return 0;
};

export const aiPlay = (playerCards: Card[], prevHand: Hand | null): Card[] => {
  const sorted = sortCards(playerCards);
  
  // If it's AI's turn to start a new hand
  if (!prevHand || prevHand.type === HandType.None) {
    // Try to play the smallest single card first (simple strategy)
    return [sorted[sorted.length - 1]];
  }

  // Try to find a hand that can beat prevHand
  // This is a very simplified AI. Real Dou Dizhu AI is complex.
  // We'll just try to find a matching type with a higher rank.
  
  const possibleHands: Card[][] = [];

  // Helper to find combinations
  const findCombinations = (size: number) => {
    const groups: Record<number, Card[]> = {};
    sorted.forEach(c => {
      groups[c.rank] = groups[c.rank] || [];
      groups[c.rank].push(c);
    });
    return Object.values(groups).filter(g => g.length >= size).map(g => g.slice(0, size));
  };

  if (prevHand.type === HandType.Single) {
    const singles = sorted.filter(c => c.rank > prevHand.mainRank);
    if (singles.length > 0) possibleHands.push([singles[singles.length - 1]]);
  } else if (prevHand.type === HandType.Pair) {
    const pairs = findCombinations(2).filter(p => p[0].rank > prevHand.mainRank);
    if (pairs.length > 0) possibleHands.push(pairs[pairs.length - 1]);
  } else if (prevHand.type === HandType.Triple) {
    const triples = findCombinations(3).filter(t => t[0].rank > prevHand.mainRank);
    if (triples.length > 0) possibleHands.push(triples[triples.length - 1]);
  }

  // Check for bombs if no normal hand found
  if (possibleHands.length === 0 && prevHand.type !== HandType.Bomb && prevHand.type !== HandType.Rocket) {
    const bombs = findCombinations(4);
    if (bombs.length > 0) possibleHands.push(bombs[bombs.length - 1]);
    
    const hasRocket = sorted.some(c => c.rank === Rank.BlackJoker) && sorted.some(c => c.rank === Rank.RedJoker);
    if (hasRocket) {
      possibleHands.push(sorted.filter(c => c.rank === Rank.BlackJoker || c.rank === Rank.RedJoker));
    }
  }

  // Pick the smallest possible hand that beats the previous one
  if (possibleHands.length > 0) {
    for (const handCards of possibleHands) {
      const hand = analyzeHand(handCards);
      if (canBeat(hand, prevHand)) {
        return handCards;
      }
    }
  }

  return []; // Pass
};
