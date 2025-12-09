
import React, { useState, useEffect } from 'react';
import { Chess, Square, Move } from 'chess.js';
import { GameSession, User } from '../types';
import { Flag, Crown, Handshake, Check, RotateCcw, Clock, X, HelpCircle } from 'lucide-react';
import { db } from '../services/firebase';

interface ChessGameProps {
  chatId: string;
  game: GameSession;
  currentUser: User;
  onClose: () => void; // Now acts as Resign or Close
  updateGame: (updates: any) => void;
}

const MAX_TIME = 15 * 60 * 1000; // 15 Minutes

const formatTime = (ms: number) => {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

const HelpModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
    <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-6 animate-in fade-in" onClick={onClose}>
        <div className="bg-[#1a1a1a] border border-white/20 p-6 rounded-2xl max-w-sm w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><HelpCircle/> Chess Rules</h3>
            <p className="text-gray-300 text-sm whitespace-pre-line leading-relaxed">
                Standard Chess Rules apply.
                
                - Tap a piece to select, tap a highlighted square to move.
                - Pawns promote to Queens automatically.
                - 15 minute timer per player.
                
                <b>Tournament Rules:</b>
                - Win to advance.
                - Draw results in an immediate rematch.
            </p>
            <button onClick={onClose} className="mt-6 w-full bg-white/10 hover:bg-white/20 py-2 rounded-lg font-bold text-white">Got it</button>
        </div>
    </div>
);

export const ChessGame: React.FC<ChessGameProps> = ({ chatId, game, currentUser, onClose, updateGame }) => {
  const [chess] = useState(new Chess());
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [possibleMoves, setPossibleMoves] = useState<Move[]>([]); 
  const [showHelp, setShowHelp] = useState(false);
  
  // Timers
  const [whiteTimer, setWhiteTimer] = useState(MAX_TIME);
  const [blackTimer, setBlackTimer] = useState(MAX_TIME);

  // Local Move Confirmation State (Single Player / Play-by-Post only)
  const [pendingMove, setPendingMove] = useState<{from: string, to: string, promotion?: string} | null>(null);
  const [promotionMove, setPromotionMove] = useState<{from: string, to: string} | null>(null);

  const isMultiplayer = game.isMultiplayer;

  // Sync game state from Firebase
  useEffect(() => {
    if (game.data?.fen) {
      try {
        if (!pendingMove || isMultiplayer) {
            chess.load(game.data.fen);
        }
      } catch (e) {
        console.error("Invalid FEN loaded", e);
      }
    }
  }, [game.data?.fen, pendingMove, isMultiplayer]);

  // Timer Sync Logic
  useEffect(() => {
      if (game.whiteTime !== undefined) setWhiteTimer(game.whiteTime);
      if (game.blackTime !== undefined) setBlackTimer(game.blackTime);

      const interval = setInterval(() => {
          if (game.status === 'playing' && game.active && !game.winner) {
              const now = Date.now();
              const elapsed = now - (game.lastMoveTime || now);
              
              if (chess.turn() === 'w') {
                  const newTime = (game.whiteTime || MAX_TIME) - elapsed;
                  setWhiteTimer(newTime > 0 ? newTime : 0);
                  if (newTime <= 0 && isMultiplayer) handleTimeout('w');
              } else {
                  const newTime = (game.blackTime || MAX_TIME) - elapsed;
                  setBlackTimer(newTime > 0 ? newTime : 0);
                  if (newTime <= 0 && isMultiplayer) handleTimeout('b');
              }
          }
      }, 1000);

      return () => clearInterval(interval);
  }, [game.whiteTime, game.blackTime, game.lastMoveTime, game.status, game.active, chess.turn()]);

  const handleTimeout = (color: 'w' | 'b') => {
      const myColor = currentUser.uid === game.players.p1 ? 'w' : 'b';
      if (color !== myColor && !game.winner) {
          endGame(currentUser.uid, currentUser.name, 'Timeout');
      }
  };

  const isPlayerWhite = currentUser.uid === game.players.p1;
  const isPlayerBlack = currentUser.uid === game.players.p2;
  const isSpectator = !isPlayerWhite && !isPlayerBlack;
  const myTurn = (game.turn === currentUser.uid);

  const boardOrientation = isPlayerBlack ? 'black' : 'white';

  const handleSquareClick = (square: Square) => {
    if (!myTurn || isSpectator || game.winner || (pendingMove && !isMultiplayer)) return;

    const piece = chess.get(square);
    if (piece && piece.color === (isPlayerWhite ? 'w' : 'b')) {
      setSelectedSquare(square);
      const moves = chess.moves({ square, verbose: true });
      setPossibleMoves(moves);
      return;
    }

    if (selectedSquare) {
      const move = possibleMoves.find(m => m.to === square);

      if (move) {
        if (move.flags.includes('p')) {
            setPromotionMove({ from: selectedSquare, to: square });
            return;
        }
        
        if (isMultiplayer) {
            executeMove(selectedSquare, square);
        } else {
            setPendingMove({ from: selectedSquare, to: square });
            setSelectedSquare(null);
            setPossibleMoves([]);
        }
      } else {
          setSelectedSquare(null);
          setPossibleMoves([]);
      }
    }
  };

  const executeMove = (from: string, to: string, promotion: string = 'q') => {
      const move = chess.move({ from, to, promotion });
      if (!move) return;

      const nextTurn = game.turn === game.players.p1 ? game.players.p2 : game.players.p1;
      
      let updates: any = {
          'data/fen': chess.fen(),
          'data/pgn': chess.pgn(),
          'turn': nextTurn,
          'data/drawOffer': null,
          'lastMoveTime': Date.now()
      };

      if (isMultiplayer) {
          if (chess.turn() === 'b') { 
             updates['whiteTime'] = whiteTimer;
          } else {
             updates['blackTime'] = blackTimer;
          }
      }

      if (chess.isCheckmate()) {
          endGame(currentUser.uid, currentUser.name, 'Checkmate');
          return;
      } else if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition()) {
          endGame('draw', 'Draw', 'Draw');
          return;
      }

      updateGame(updates);
      
      setSelectedSquare(null);
      setPossibleMoves([]);
      setPromotionMove(null);
  };

  const confirmMove = () => {
      if (!pendingMove) return;
      executeMove(pendingMove.from, pendingMove.to, pendingMove.promotion);
      setPendingMove(null);
  };

  const endGame = (winnerId: string, winnerName: string, reason: string) => {
      // NOTE: Logic for handling tournament draws/rematches happens in ChatScreen
      // based on the winnerId being 'draw'.
      
      const updates: any = {
          winner: winnerId,
          winnerName: winnerName,
          status: 'finished',
          'data/endReason': reason
      };
      
      updateGame(updates);
      if (isMultiplayer && winnerId !== 'draw') {
          updateLeaderboard(winnerId);
      }
  };

  const handleResign = () => {
      // If game is over, just close
      if (game.winner) {
          onClose();
          return;
      }

      // If active, force opponent win
      const opponentId = currentUser.uid === game.players.p1 ? game.players.p2 : game.players.p1;
      const opponentName = currentUser.uid === game.players.p1 ? game.players.p2Name : game.players.p1Name;
      
      if (opponentId && opponentName) {
          endGame(opponentId, opponentName, 'Resignation');
      }
  };

  const updateLeaderboard = (winnerId: string) => {
      const p1 = game.players.p1;
      const p2 = game.players.p2!;
      
      const updateScore = (uid: string, delta: number) => {
          db.ref(`leaderboards/chess/${uid}`).transaction((current) => {
             if (!current) {
                 return { score: Math.max(0, delta), name: uid === p1 ? game.players.p1Name : game.players.p2Name };
             }
             return { ...current, score: Math.max(0, (current.score || 0) + delta) };
          });
      };

      if (winnerId === 'draw') {
          updateScore(p1, 1);
          updateScore(p2, 1);
      } else {
          updateScore(winnerId, 2);
          updateScore(winnerId === p1 ? p2 : p1, -1);
      }
  };

  const undoPendingMove = () => {
      if (!pendingMove) return;
      chess.undo();
      setPendingMove(null);
  };

  const handleDrawOffer = () => {
      if (game.data?.drawOffer === currentUser.uid) {
          updateGame({ 'data/drawOffer': null });
      } else if (game.data?.drawOffer) {
          endGame('draw', 'Draw', 'Agreement');
      } else {
          updateGame({ 'data/drawOffer': currentUser.uid });
      }
  };

  const getPieceSymbol = (p: { type: string, color: string } | null) => {
      if (!p) return null;
      const symbols: Record<string, string> = {
          'w-p': '♙', 'w-r': '♖', 'w-n': '♘', 'w-b': '♗', 'w-q': '♕', 'w-k': '♔',
          'b-p': '♟', 'b-r': '♜', 'b-n': '♞', 'b-b': '♝', 'b-q': '♛', 'b-k': '♚'
      };
      return symbols[`${p.color}-${p.type}`];
  };

  // Render Board
  const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
  
  const displayRanks = boardOrientation === 'white' ? ranks : [...ranks].reverse();
  const displayFiles = boardOrientation === 'white' ? files : [...files].reverse();

  return (
    <div className={`flex flex-col items-center bg-[#262421] rounded-xl shadow-2xl border border-[#444] w-full mx-auto relative font-['Montserrat'] ${isMultiplayer ? 'h-full justify-center' : 'p-4 max-w-md'}`}>
      
      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}

      {/* Draw Offer */}
      {game.active && game.data?.drawOffer && game.data.drawOffer !== currentUser.uid && !game.winner && (
          <div className="absolute top-24 left-0 right-0 z-30 flex justify-center animate-in slide-in-from-top">
              <div className="bg-[#1a1a1a] border border-yellow-500 p-3 rounded-lg shadow-xl flex items-center gap-3">
                  <Handshake size={20} className="text-yellow-500"/>
                  <span className="text-sm font-bold text-white">Draw offered</span>
                  <button onClick={handleDrawOffer} className="bg-green-600 px-3 py-1 rounded text-xs font-bold text-white">Accept</button>
                  <button onClick={() => updateGame({ 'data/drawOffer': null })} className="bg-red-900 px-3 py-1 rounded text-xs font-bold text-white">Decline</button>
              </div>
          </div>
      )}

      {/* Header */}
      <div className="w-full max-w-md flex justify-between items-center mb-4 text-[#bdbdbd]">
          <div className={`flex items-center gap-3 bg-[#1a1a1a] px-4 py-2 rounded-xl border ${game.turn === (boardOrientation === 'white' ? game.players.p2 : game.players.p1) ? 'border-green-500' : 'border-white/5'} transition-all`}>
              <div className="flex flex-col">
                   <span className="text-xs font-bold truncate max-w-[80px]">{boardOrientation === 'white' ? game.players.p2Name : game.players.p1Name}</span>
                   {isMultiplayer && <span className={`text-sm font-mono flex items-center gap-1 ${((boardOrientation === 'white' ? blackTimer : whiteTimer) < 30000) ? 'text-red-500 animate-pulse' : ''}`}><Clock size={10}/> {formatTime(boardOrientation === 'white' ? blackTimer : whiteTimer)}</span>}
              </div>
          </div>
          
          <div className="flex gap-2">
              <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white p-2 bg-white/5 rounded-lg border border-white/5 hover:border-white/20"><HelpCircle size={16}/></button>
              {/* Close/Resign Button */}
              <button onClick={handleResign} className="text-red-500 hover:text-red-300 bg-white/5 p-2 rounded-lg font-bold text-xs border border-white/5 hover:border-red-500/50 transition-colors">
                  {game.winner ? <X size={20}/> : <Flag size={20}/>}
              </button>
          </div>
          
          <div className={`flex items-center gap-3 bg-[#1a1a1a] px-4 py-2 rounded-xl border ${game.turn === currentUser.uid ? 'border-green-500' : 'border-white/5'} transition-all`}>
               <div className="flex flex-col items-end">
                   <span className="text-xs font-bold truncate max-w-[80px]">{currentUser.name} (You)</span>
                   {isMultiplayer && <span className={`text-sm font-mono flex items-center gap-1 ${((boardOrientation === 'white' ? whiteTimer : blackTimer) < 30000) ? 'text-red-500 animate-pulse' : ''}`}><Clock size={10}/> {formatTime(boardOrientation === 'white' ? whiteTimer : blackTimer)}</span>}
               </div>
          </div>
      </div>

      {/* The Board */}
      <div className="relative border-[6px] border-[#3e3933] rounded shadow-2xl select-none bg-[#3e3933]">
          <div className="grid grid-cols-8 grid-rows-8 w-[320px] h-[320px] md:w-[360px] md:h-[360px]">
              {displayRanks.map((rank) => (
                  displayFiles.map((file) => {
                      const square = `${file}${rank}` as Square;
                      const isDark = (files.indexOf(file) + ranks.indexOf(rank)) % 2 === 1;
                      const piece = chess.get(square);
                      const isSelected = selectedSquare === square;
                      
                      const possibleMove = possibleMoves.find(m => m.to === square);
                      const isPossible = !!possibleMove;
                      const isCapture = isPossible && possibleMove.flags.includes('c');
                      const isCheck = piece && piece.type === 'k' && chess.inCheck() && piece.color === chess.turn();

                      return (
                          <div 
                              key={square}
                              onClick={() => handleSquareClick(square)}
                              className={`
                                  relative flex items-center justify-center text-4xl cursor-pointer
                                  ${isDark ? 'bg-[#b58863]' : 'bg-[#f0d9b5]'}
                                  ${isSelected ? 'bg-[#bbc437]' : ''}
                                  ${game.data?.lastMove === square ? 'bg-yellow-200/50' : ''}
                              `}
                          >
                              {/* Labels */}
                              {file === (boardOrientation === 'white' ? 'a' : 'h') && (
                                <span className={`absolute top-0.5 left-0.5 text-[8px] font-bold ${isDark ? 'text-[#f0d9b5]' : 'text-[#b58863]'}`}>{rank}</span>
                              )}
                              {rank === (boardOrientation === 'white' ? '1' : '8') && (
                                <span className={`absolute bottom-0 right-0.5 text-[8px] font-bold ${isDark ? 'text-[#f0d9b5]' : 'text-[#b58863]'}`}>{file}</span>
                              )}

                              {/* Piece */}
                              <span 
                                className={`drop-shadow-md z-10 select-none ${piece?.color === 'w' ? 'text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.8)]' : 'text-black'} ${isCheck ? 'animate-bounce text-red-600' : ''}`}
                                style={{ textShadow: piece?.color === 'w' ? '0px 1px 2px black' : 'none' }}
                              >
                                  {getPieceSymbol(piece)}
                              </span>

                              {/* Valid Move Markers */}
                              {isPossible && !isCapture && (
                                  <div className="absolute w-3 h-3 bg-black/20 rounded-full"></div>
                              )}
                              {isCapture && (
                                  <div className="absolute inset-0 border-4 border-black/20 rounded-full m-1"></div>
                              )}
                          </div>
                      );
                  })
              ))}
          </div>
          
          {/* Promotion Modal */}
          {promotionMove && (
              <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded z-20 animate-in fade-in">
                  <div className="bg-[#262421] p-3 rounded-xl border border-[#b58863] flex gap-2 shadow-2xl">
                      {['q', 'r', 'b', 'n'].map(p => (
                          <button 
                            key={p} 
                            onClick={() => executeMove(promotionMove.from, promotionMove.to, p)}
                            className="w-12 h-12 bg-[#b58863] rounded-lg flex items-center justify-center text-3xl hover:bg-[#a07452] hover:scale-110 transition-transform"
                          >
                              {getPieceSymbol({ type: p, color: chess.turn() })}
                          </button>
                      ))}
                  </div>
              </div>
          )}

          {/* Move Confirmation Overlay (Only for Play-by-Post) */}
          {!isMultiplayer && pendingMove && (
              <div className="absolute inset-x-0 bottom-4 z-40 flex justify-center animate-in slide-in-from-bottom">
                  <div className="bg-[#1a1a1a] border border-white/20 p-2 rounded-xl shadow-2xl flex gap-3">
                      <button onClick={confirmMove} className="bg-green-600 hover:bg-green-500 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg transition-transform hover:scale-105">
                          <Check size={18}/> Confirm
                      </button>
                      <button onClick={undoPendingMove} className="bg-red-600 hover:bg-red-500 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 shadow-lg transition-transform hover:scale-105">
                          <RotateCcw size={18}/> Undo
                      </button>
                  </div>
              </div>
          )}

          {/* Game Over Overlay */}
          {game.winner && (
              <div className="absolute inset-0 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center z-50 text-white animate-in zoom-in rounded-lg">
                  {game.winner === 'draw' ? <Handshake size={64} className="text-gray-400 mb-4"/> : <Crown size={64} className="text-yellow-500 mb-4"/>}
                  <h2 className="text-3xl font-bold mb-2 text-center">{game.winner === 'draw' ? 'Game Drawn' : (game.winner === currentUser.uid ? 'You Won!' : 'You Lost')}</h2>
                  <p className="text-gray-400 text-sm mb-8 uppercase tracking-wider font-bold">{game.data?.endReason || 'Resignation'}</p>
                  
                  {game.winner !== 'draw' && (
                     <p className="mb-4 text-lg">Winner: <span className="text-yellow-400 font-bold">{game.winnerName}</span></p>
                  )}
                  
                  {isMultiplayer && (
                      <div className={`px-4 py-1 rounded mb-6 text-sm font-bold ${game.winner === currentUser.uid ? 'bg-green-500/20 text-green-400' : (game.winner === 'draw' ? 'bg-gray-500/20 text-gray-400' : 'bg-red-500/20 text-red-400')}`}>
                          {game.winner === currentUser.uid ? '+2 Points' : (game.winner === 'draw' ? '+1 Point' : '-1 Point')}
                      </div>
                  )}

                  <button onClick={onClose} className="px-8 py-3 bg-[#d500f9] rounded-full font-bold shadow-lg hover:bg-[#a900c6] hover:scale-105 transition-all">Close Game</button>
              </div>
          )}
      </div>

      {/* Multiplayer Actions */}
      {!game.winner && !isSpectator && isMultiplayer && (
          <div className="flex gap-4 mt-6 w-full max-w-md justify-center">
              <button 
                  onClick={handleResign} // Resign Trigger
                  className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold bg-red-900/20 text-red-400 border border-red-500/30 hover:bg-red-900/40 transition-colors"
              >
                  <Flag size={16} /> Resign Game
              </button>
              <button 
                  onClick={handleDrawOffer}
                  disabled={!!pendingMove}
                  className={`flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold transition-colors border ${game.data?.drawOffer === currentUser.uid ? 'bg-yellow-600/50 text-yellow-200 border-yellow-500 animate-pulse' : 'bg-[#2a2a2a] text-gray-400 border-white/10 hover:bg-[#333] hover:text-white'} disabled:opacity-50`}
              >
                  <Handshake size={16} /> {game.data?.drawOffer === currentUser.uid ? 'Cancel Offer' : 'Offer Draw'}
              </button>
          </div>
      )}
    </div>
  );
};
