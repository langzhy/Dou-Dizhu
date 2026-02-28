import { Type } from "@google/genai";

export enum Suit {
  Spade = '♠',
  Heart = '♥',
  Club = '♣',
  Diamond = '♦',
  Joker = 'Joker'
}

export enum Rank {
  Three = 3,
  Four = 4,
  Five = 5,
  Six = 6,
  Seven = 7,
  Eight = 8,
  Nine = 9,
  Ten = 10,
  Jack = 11,
  Queen = 12,
  King = 13,
  Ace = 14,
  Two = 15,
  BlackJoker = 16,
  RedJoker = 17
}

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  label: string;
}

export enum HandType {
  None = 'None',
  Single = 'Single',
  Pair = 'Pair',
  Triple = 'Triple',
  TripleWithOne = 'TripleWithOne',
  TripleWithTwo = 'TripleWithTwo',
  Straight = 'Straight',
  DoubleStraight = 'DoubleStraight',
  TripleStraight = 'TripleStraight',
  TripleStraightWithOne = 'TripleStraightWithOne',
  TripleStraightWithTwo = 'TripleStraightWithTwo',
  QuadWithTwo = 'QuadWithTwo',
  Bomb = 'Bomb',
  Rocket = 'Rocket'
}

export interface Hand {
  type: HandType;
  cards: Card[];
  mainRank: number; // The rank used for comparison (e.g., the rank of the triple in triple-with-one)
  length: number; // For straights
}

export enum GameState {
  Waiting = 'Waiting',
  Dealing = 'Dealing',
  Bidding = 'Bidding',
  Playing = 'Playing',
  GameOver = 'GameOver'
}

export enum PlayerType {
  Human = 'Human',
  AI = 'AI'
}

export enum Identity {
  Unknown = 'Unknown',
  Landlord = 'Landlord',
  Peasant = 'Peasant'
}

export interface Player {
  id: number;
  name: string;
  type: PlayerType;
  cards: Card[];
  identity: Identity;
  isTurn: boolean;
  score: number;
}
