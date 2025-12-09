
import React, { useState } from 'react';
import { GameSession, User } from '../types';
import { X, Hand, Scissors, Square, Trophy, HelpCircle } from 'lucide-react';

interface RPSProps {
  game: GameSession;
  currentUser: User;
  onMove: (move: string) => void;
  onClose: () => void;
}

const HelpModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
    <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-6 animate-in fade-in" onClick={onClose}>
        <div className="bg-[#1a1a1a] border border-white/20 p-6 rounded-2xl max-w-sm w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><HelpCircle/> How to Play</h3>
            <p className="text-gray-300 text-sm whitespace-pre-line leading-relaxed">
                Classic Rock, Paper, Scissors.
                
                - Rock beats Scissors.
                - Scissors beats Paper.
                - Paper beats Rock.
                
                Best luck wins!
            </p>
            <button onClick={onClose} className="mt-6 w-full bg-white/10 hover:bg-white/20 py-2 rounded-lg font-bold text-white">Got it</button>
        </div>
    </div>
);

export const RockPaperScissors: React.FC<RPSProps> = ({ game, currentUser, onMove, onClose }) => {
  const p1 = game.data?.p1 || {}; // { uid, move }
  const p2 = game.data?.p2 || {}; 
  const [showHelp, setShowHelp] = useState(false);
  
  const myMove = p1.uid === currentUser.uid ? p1.move : (p2.uid === currentUser.uid ? p2.move : null);
  const opponentMove = p1.uid !== currentUser.uid ? p1.move : (p2.uid !== currentUser.uid ? p2.move : null);
  
  const isWinner = !!game.winner;
  
  const choices = [
      { id: 'rock', icon: <Square size={24} />, label: 'Rock' },
      { id: 'paper', icon: <Hand size={24} />, label: 'Paper' },
      { id: 'scissors', icon: <Scissors size={24} />, label: 'Scissors' },
  ];

  return (
    <div className="bg-[#151515] p-4 rounded-xl border border-[#d500f9] flex flex-col items-center gap-4 shadow-2xl w-full max-w-xs mx-auto relative">
        {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
        <div className="flex justify-between w-full items-center">
            <h3 className="text-[#d500f9] font-bold">Rock Paper Scissors</h3>
            <div className="flex gap-2">
                <button onClick={() => setShowHelp(true)}><HelpCircle size={16} className="text-gray-400 hover:text-white"/></button>
                <button onClick={onClose}><X size={16} /></button>
            </div>
        </div>

        {isWinner ? (
             <div className="text-center py-4">
                 <Trophy className="mx-auto text-yellow-400 mb-2" size={32} />
                 <p className="text-white font-bold text-lg">{game.winner === 'draw' ? "It's a Draw!" : `${game.winnerName} Won!`}</p>
                 <div className="flex gap-4 mt-4 justify-center">
                    <div className="text-center">
                        <span className="text-xs text-gray-500">You</span>
                        <div className="text-2xl mt-1">{choices.find(c=>c.id === myMove)?.icon}</div>
                    </div>
                    <div className="text-center">
                        <span className="text-xs text-gray-500">Them</span>
                        <div className="text-2xl mt-1">{choices.find(c=>c.id === opponentMove)?.icon}</div>
                    </div>
                 </div>
             </div>
        ) : (
            <div className="w-full">
                <p className="text-center text-gray-400 mb-4">
                    {myMove ? "Waiting for opponent..." : "Choose your weapon!"}
                </p>
                
                <div className="flex justify-around">
                    {choices.map(c => (
                        <button 
                            key={c.id}
                            onClick={() => !myMove && onMove(c.id)}
                            disabled={!!myMove}
                            className={`p-4 rounded-full border-2 transition-all transform hover:scale-110 ${myMove === c.id ? 'bg-[#d500f9] border-[#d500f9] text-white' : 'border-[#333] text-gray-400 hover:border-[#d500f9] hover:text-[#d500f9]'}`}
                        >
                            {c.icon}
                        </button>
                    ))}
                </div>
            </div>
        )}
    </div>
  );
};
