import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Card, GameState, Hand, Identity, Player, PlayerType, Rank, Suit } from './types';
import { createDeck, shuffle, sortCards, analyzeHand, canBeat } from './gameEngine';
import { aiBid, aiPlay } from './ai';
import { Trophy, User, Cpu, Play, RotateCcw, Info, MessageCircle } from 'lucide-react';
import confetti from 'canvas-confetti';

interface CardComponentProps {
  card: Card;
  isSelected?: boolean;
  onClick?: () => void;
  isFaceUp?: boolean;
  className?: string;
}

const CardComponent: React.FC<CardComponentProps> = ({ card, isSelected, onClick, isFaceUp = true, className = "" }) => {
  const isRed = card.suit === Suit.Heart || card.suit === Suit.Diamond || card.rank === Rank.RedJoker;
  
  return (
    <motion.div
      layout
      initial={{ y: 50, opacity: 0 }}
      animate={{ y: isSelected ? -20 : 0, opacity: 1 }}
      whileHover={{ scale: 1.05, zIndex: 10 }}
      onClick={onClick}
      className={`relative w-16 h-24 sm:w-20 sm:h-32 bg-white rounded-lg shadow-md border-2 ${isSelected ? 'border-pink-400' : 'border-gray-200'} cursor-pointer flex flex-col items-center justify-center select-none ${className}`}
    >
      {isFaceUp ? (
        <>
          <div className={`absolute top-1 left-1 text-xs sm:text-sm font-bold ${isRed ? 'text-red-500' : 'text-gray-800'}`}>
            {card.label}
          </div>
          <div className={`text-2xl sm:text-4xl ${isRed ? 'text-red-500' : 'text-gray-800'}`}>
            {card.suit === Suit.Joker ? (card.rank === Rank.RedJoker ? '🐱' : '👤') : card.suit}
          </div>
          <div className={`absolute bottom-1 right-1 text-xs sm:text-sm font-bold rotate-180 ${isRed ? 'text-red-500' : 'text-gray-800'}`}>
            {card.label}
          </div>
        </>
      ) : (
        <div className="w-full h-full bg-pink-500 rounded-md flex items-center justify-center border-4 border-white">
          <div className="text-white text-2xl">🐾</div>
        </div>
      )}
    </motion.div>
  );
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.Waiting);
  const [players, setPlayers] = useState<Player[]>([
    { id: 0, name: '你 (Kitty)', type: PlayerType.Human, cards: [], identity: Identity.Unknown, isTurn: false, score: 0 },
    { id: 1, name: '喵喵 AI 1', type: PlayerType.AI, cards: [], identity: Identity.Unknown, isTurn: false, score: 0 },
    { id: 2, name: '喵喵 AI 2', type: PlayerType.AI, cards: [], identity: Identity.Unknown, isTurn: false, score: 0 },
  ]);
  const [bottomCards, setBottomCards] = useState<Card[]>([]);
  const [lastHand, setLastHand] = useState<Hand | null>(null);
  const [lastPlayerId, setLastPlayerId] = useState<number | null>(null);
  const [selectedCards, setSelectedCards] = useState<string[]>([]);
  const [currentBidder, setCurrentBidder] = useState<number>(0);
  const [highestBid, setHighestBid] = useState<number>(0);
  const [landlordId, setLandlordId] = useState<number | null>(null);
  const [gameLog, setGameLog] = useState<string[]>([]);
  const [winnerId, setWinnerId] = useState<number | null>(null);

  const addLog = (msg: string) => setGameLog(prev => [msg, ...prev].slice(0, 5));

  const initGame = () => {
    const deck = shuffle(createDeck());
    const p0 = sortCards(deck.slice(0, 17));
    const p1 = sortCards(deck.slice(17, 34));
    const p2 = sortCards(deck.slice(34, 51));
    const bottom = deck.slice(51);

    setPlayers(prev => [
      { ...prev[0], cards: p0, identity: Identity.Unknown, isTurn: false },
      { ...prev[1], cards: p1, identity: Identity.Unknown, isTurn: false },
      { ...prev[2], cards: p2, identity: Identity.Unknown, isTurn: false },
    ]);
    setBottomCards(bottom);
    setGameState(GameState.Bidding);
    setCurrentBidder(Math.floor(Math.random() * 3));
    setHighestBid(0);
    setLandlordId(null);
    setLastHand(null);
    setLastPlayerId(null);
    setWinnerId(null);
    addLog("游戏开始，开始叫分！");
  };

  const handleBid = (score: number) => {
    if (score > highestBid) {
      setHighestBid(score);
      setLandlordId(currentBidder);
    }

    if (score === 3 || (currentBidder + 1) % 3 === (landlordId === null ? (currentBidder + 1) % 3 : landlordId) && highestBid > 0) {
      // Bidding ends
      const finalLandlordId = score === 3 ? currentBidder : (landlordId ?? 0);
      setLandlordId(finalLandlordId);
      setPlayers(prev => prev.map(p => ({
        ...p,
        identity: p.id === finalLandlordId ? Identity.Landlord : Identity.Peasant,
        cards: p.id === finalLandlordId ? sortCards([...p.cards, ...bottomCards]) : p.cards,
        isTurn: p.id === finalLandlordId
      })));
      setGameState(GameState.Playing);
      addLog(`${players[finalLandlordId].name} 成为地主！`);
    } else {
      setCurrentBidder((currentBidder + 1) % 3);
    }
  };

  // AI Bidding Logic
  useEffect(() => {
    if (gameState === GameState.Bidding && players[currentBidder].type === PlayerType.AI) {
      const timer = setTimeout(() => {
        const bid = aiBid(players[currentBidder].cards);
        handleBid(bid > highestBid ? bid : 0);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [gameState, currentBidder, highestBid]);

  const playHand = (playerId: number, cards: Card[]) => {
    const hand = analyzeHand(cards);
    
    if (cards.length > 0) {
      if (!canBeat(hand, lastHand) && lastPlayerId !== playerId) {
        addLog("牌型不合法或无法压过上家");
        return;
      }
      setLastHand(hand);
      setLastPlayerId(playerId);
      setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, cards: p.cards.filter(c => !cards.find(sc => sc.id === c.id)) } : p));
      addLog(`${players[playerId].name} 出牌: ${hand.type}`);
    } else {
      addLog(`${players[playerId].name} 不要`);
    }

    setSelectedCards([]);
    
    // Check win condition
    const currentPlayer = players[playerId];
    if (currentPlayer.cards.length - cards.length === 0) {
      setWinnerId(playerId);
      setGameState(GameState.GameOver);
      confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } });
      return;
    }

    // Next turn
    const nextId = (playerId + 1) % 3;
    setPlayers(prev => prev.map(p => ({ ...p, isTurn: p.id === nextId })));
  };

  // AI Playing Logic
  useEffect(() => {
    if (gameState === GameState.Playing) {
      const activePlayer = players.find(p => p.isTurn);
      if (activePlayer && activePlayer.type === PlayerType.AI) {
        const timer = setTimeout(() => {
          const cardsToPlay = aiPlay(activePlayer.cards, lastPlayerId === activePlayer.id ? null : lastHand);
          playHand(activePlayer.id, cardsToPlay);
        }, 1500);
        return () => clearTimeout(timer);
      }
    }
  }, [gameState, players, lastHand, lastPlayerId]);

  const toggleCardSelection = (cardId: string) => {
    setSelectedCards(prev => prev.includes(cardId) ? prev.filter(id => id !== cardId) : [...prev, cardId]);
  };

  const handleHumanPlay = () => {
    const cards = players[0].cards.filter(c => selectedCards.includes(c.id));
    playHand(0, cards);
  };

  const handlePass = () => {
    if (lastPlayerId === 0 || lastPlayerId === null) return;
    playHand(0, []);
  };

  return (
    <div className="min-h-screen bg-pink-50 font-sans text-gray-800 p-4 flex flex-col items-center overflow-hidden">
      {/* Header */}
      <header className="w-full max-w-4xl flex justify-between items-center mb-4 bg-white p-4 rounded-2xl shadow-sm border border-pink-100">
        <div className="flex items-center gap-2">
          <div className="bg-pink-500 p-2 rounded-full">
            <Trophy className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-pink-600">Kitty Dou Dizhu</h1>
        </div>
        <div className="flex gap-4">
          {bottomCards.length > 0 && (
            <div className="flex gap-1">
              {bottomCards.map((c, i) => (
                <div key={i} className="w-8 h-12 bg-white border border-gray-200 rounded flex items-center justify-center text-[10px]">
                  {gameState === GameState.Playing ? `${c.label}${c.suit}` : '🐾'}
                </div>
              ))}
            </div>
          )}
        </div>
      </header>

      {/* Game Board */}
      <main className="relative w-full max-w-6xl flex-1 flex flex-col justify-between items-center py-8">
        
        {/* Top Player (AI 2) */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div className={`flex flex-col items-center p-3 rounded-xl ${players[2].isTurn ? 'bg-pink-200 ring-4 ring-pink-400' : 'bg-white'} shadow-md transition-all`}>
            <Cpu className="w-8 h-8 text-pink-500 mb-1" />
            <span className="text-xs font-bold">{players[2].name}</span>
            <span className="text-xs text-pink-600">剩 {players[2].cards.length} 张</span>
            {players[2].identity !== Identity.Unknown && (
              <span className={`text-[10px] px-2 py-0.5 rounded-full mt-1 ${players[2].identity === Identity.Landlord ? 'bg-orange-500 text-white' : 'bg-blue-500 text-white'}`}>
                {players[2].identity === Identity.Landlord ? '地主' : '农民'}
              </span>
            )}
          </div>
          {lastPlayerId === 2 && lastHand && (
            <div className="mt-4 flex gap-1 -ml-8">
              {lastHand.cards.map(c => <CardComponent key={c.id} card={c} className="scale-75 origin-top" />)}
            </div>
          )}
        </div>

        {/* Middle Section (AI 1 and Last Hand) */}
        <div className="w-full flex justify-between items-center px-4 sm:px-12">
          {/* Left Player (AI 1) */}
          <div className="flex flex-col items-center">
            <div className={`flex flex-col items-center p-3 rounded-xl ${players[1].isTurn ? 'bg-pink-200 ring-4 ring-pink-400' : 'bg-white'} shadow-md transition-all`}>
              <Cpu className="w-8 h-8 text-pink-500 mb-1" />
              <span className="text-xs font-bold">{players[1].name}</span>
              <span className="text-xs text-pink-600">剩 {players[1].cards.length} 张</span>
              {players[1].identity !== Identity.Unknown && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full mt-1 ${players[1].identity === Identity.Landlord ? 'bg-orange-500 text-white' : 'bg-blue-500 text-white'}`}>
                  {players[1].identity === Identity.Landlord ? '地主' : '农民'}
                </span>
              )}
            </div>
            {lastPlayerId === 1 && lastHand && (
              <div className="mt-4 flex flex-wrap gap-1 max-w-[150px]">
                {lastHand.cards.map(c => <CardComponent key={c.id} card={c} className="scale-75 origin-left" />)}
              </div>
            )}
          </div>

          {/* Center: Last Hand Display */}
          <div className="flex-1 flex flex-col items-center justify-center min-h-[200px]">
            {gameState === GameState.Waiting && (
              <motion.button
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                onClick={initGame}
                className="bg-pink-500 hover:bg-pink-600 text-white px-8 py-4 rounded-full font-bold text-xl shadow-lg flex items-center gap-2"
              >
                <Play fill="currentColor" /> 开始游戏
              </motion.button>
            )}

            {gameState === GameState.Bidding && (
              <div className="bg-white/80 backdrop-blur-sm p-6 rounded-3xl shadow-xl border border-pink-100 flex flex-col items-center">
                <h3 className="text-lg font-bold mb-4 text-pink-600">轮到 {players[currentBidder].name} 叫分</h3>
                {players[currentBidder].type === PlayerType.Human ? (
                  <div className="flex gap-2">
                    {[1, 2, 3].map(score => (
                      <button
                        key={score}
                        disabled={score <= highestBid}
                        onClick={() => handleBid(score)}
                        className={`px-4 py-2 rounded-lg font-bold transition-all ${score <= highestBid ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-pink-500 text-white hover:bg-pink-600'}`}
                      >
                        {score} 分
                      </button>
                    ))}
                    <button onClick={() => handleBid(0)} className="px-4 py-2 bg-gray-500 text-white rounded-lg font-bold hover:bg-gray-600">不叫</button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-pink-500 animate-pulse">
                    <MessageCircle className="w-5 h-5" /> 思考中...
                  </div>
                )}
              </div>
            )}

            {gameState === GameState.GameOver && (
              <div className="bg-white p-8 rounded-3xl shadow-2xl border-4 border-pink-400 flex flex-col items-center text-center">
                <Trophy className="w-16 h-16 text-yellow-500 mb-4" />
                <h2 className="text-3xl font-black text-pink-600 mb-2">
                  {winnerId === 0 ? '你赢了！喵~' : `${players[winnerId!].name} 赢了！`}
                </h2>
                <p className="text-gray-500 mb-6">精彩的一局！</p>
                <button
                  onClick={initGame}
                  className="bg-pink-500 hover:bg-pink-600 text-white px-8 py-3 rounded-full font-bold shadow-md flex items-center gap-2"
                >
                  <RotateCcw className="w-5 h-5" /> 再来一局
                </button>
              </div>
            )}
          </div>

          {/* Right Placeholder for symmetry or logs */}
          <div className="w-32 hidden lg:flex flex-col gap-2">
            <div className="text-[10px] font-bold text-pink-400 uppercase tracking-widest">游戏日志</div>
            <div className="bg-white/50 p-3 rounded-xl border border-pink-100 h-48 overflow-y-auto">
              {gameLog.map((log, i) => (
                <div key={i} className="text-[10px] mb-1 border-b border-pink-50 pb-1 last:border-0">{log}</div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Player (Human) */}
        <div className="w-full flex flex-col items-center mt-8">
          {/* Controls */}
          <div className="h-12 mb-4 flex gap-4">
            {gameState === GameState.Playing && players[0].isTurn && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-4">
                <button
                  onClick={handleHumanPlay}
                  className="bg-pink-500 hover:bg-pink-600 text-white px-6 py-2 rounded-full font-bold shadow-md disabled:opacity-50"
                  disabled={selectedCards.length === 0}
                >
                  出牌
                </button>
                <button
                  onClick={handlePass}
                  className="bg-gray-500 hover:bg-gray-600 text-white px-6 py-2 rounded-full font-bold shadow-md disabled:opacity-50"
                  disabled={lastPlayerId === 0 || lastPlayerId === null}
                >
                  不要
                </button>
              </motion.div>
            )}
            {lastPlayerId === 0 && lastHand && (
              <div className="flex gap-1">
                {lastHand.cards.map(c => <CardComponent key={c.id} card={c} className="scale-75 origin-bottom" />)}
              </div>
            )}
          </div>

          {/* Cards */}
          <div className="relative w-full max-w-4xl flex justify-center items-end px-4 h-40">
            <div className="flex -space-x-8 sm:-space-x-12 hover:-space-x-6 sm:hover:-space-x-10 transition-all duration-300">
              {players[0].cards.map((card, index) => (
                <CardComponent
                  key={card.id}
                  card={card}
                  isSelected={selectedCards.includes(card.id)}
                  onClick={() => toggleCardSelection(card.id)}
                  className="transition-transform"
                />
              ))}
            </div>
            
            {/* Human Info Badge */}
            <div className={`absolute -bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center p-2 rounded-xl ${players[0].isTurn ? 'bg-pink-200 ring-4 ring-pink-400' : 'bg-white'} shadow-md transition-all z-50`}>
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-pink-500" />
                <span className="text-xs font-bold">{players[0].name}</span>
                {players[0].identity !== Identity.Unknown && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${players[0].identity === Identity.Landlord ? 'bg-orange-500 text-white' : 'bg-blue-500 text-white'}`}>
                    {players[0].identity === Identity.Landlord ? '地主' : '农民'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Logs (Overlay) */}
      <div className="lg:hidden fixed bottom-4 right-4 z-[100]">
        <button className="bg-white p-3 rounded-full shadow-lg border border-pink-100 text-pink-500" onClick={() => alert(gameLog.join('\n'))}>
          <Info className="w-6 h-6" />
        </button>
      </div>

      <style>{`
        body {
          background-image: radial-gradient(#fbcfe8 1px, transparent 1px);
          background-size: 20px 20px;
        }
      `}</style>
    </div>
  );
}
