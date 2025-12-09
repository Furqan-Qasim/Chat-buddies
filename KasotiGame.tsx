
import React, { useState, useEffect, useRef } from 'react';
import { db } from '../services/firebase';
import { GameSession, User } from '../types';
import { Minimize2, XCircle, Trophy, Send, HelpCircle, X } from 'lucide-react';

interface KasotiGameProps {
  chatId: string;
  game: GameSession;
  currentUser: User;
  onClose: () => void;
  updateGame: (updates: any) => void;
}

const HelpModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
    <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-6 animate-in fade-in" onClick={onClose}>
        <div className="bg-[#1a1a1a] border border-white/20 p-6 rounded-2xl max-w-sm w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><HelpCircle/> Kasoti 20Q Rules</h3>
            <p className="text-gray-300 text-sm whitespace-pre-line leading-relaxed">
                1. Setter chooses a secret subject (e.g., "Batman").
                2. Guesser asks Yes/No questions.
                3. Setter answers Yes, No, or Maybe.
                4. Guesser tries to guess the subject within 20 questions!
            </p>
            <button onClick={onClose} className="mt-6 w-full bg-white/10 hover:bg-white/20 py-2 rounded-lg font-bold text-white">Got it</button>
        </div>
    </div>
);

export const KasotiGame: React.FC<KasotiGameProps> = ({ chatId, game, currentUser, onClose, updateGame }) => {
  const [inputValue, setInputValue] = useState('');
  const [categoryInput, setCategoryInput] = useState(''); // New Category Input
  const [showHelp, setShowHelp] = useState(false);
  const logEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll log
  useEffect(() => {
    logEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [game.data?.log]);

  if (!game.active) return null;

  const gData = game.data || {};
  const isSetter = gData.setterId === currentUser.uid;
  const isMyTurn = game.turn === currentUser.uid;
  const isWinner = !!game.winner;

  // --- Fuzzy Matching Logic ---
  const checkAnswer = (guess: string, answer: string): boolean => {
      const cleanGuess = guess.trim().toLowerCase();
      const cleanAnswer = answer.trim().toLowerCase();

      // 1. Exact Match
      if (cleanGuess === cleanAnswer) return true;

      // 2. Partial Match
      if (cleanGuess.length >= 3 && cleanAnswer.includes(cleanGuess)) return true;
      if (cleanAnswer.length >= 3 && cleanGuess.includes(cleanAnswer)) return true;

      // 3. Levenshtein Distance (Typos)
      const levenshtein = (a: string, b: string) => {
          if (a.length === 0) return b.length;
          if (b.length === 0) return a.length;
          const matrix = [];
          for (let i = 0; i <= b.length; i++) { matrix[i] = [i]; }
          for (let j = 0; j <= a.length; j++) { matrix[0][j] = j; }
          for (let i = 1; i <= b.length; i++) {
              for (let j = 1; j <= a.length; j++) {
                  if (b.charAt(i - 1) === a.charAt(j - 1)) {
                      matrix[i][j] = matrix[i - 1][j - 1];
                  } else {
                      matrix[i][j] = Math.min(
                          matrix[i - 1][j - 1] + 1,
                          matrix[i][j - 1] + 1,
                          matrix[i - 1][j] + 1
                      );
                  }
              }
          }
          return matrix[b.length][a.length];
      };

      const dist = levenshtein(cleanGuess, cleanAnswer);
      const allowedErrors = Math.floor(cleanAnswer.length / 3) || 1; 
      
      return dist <= allowedErrors;
  };

  const handleSetSubject = () => {
    if (!inputValue.trim() || !categoryInput.trim()) return;
    updateGame({
      'data/secretSubject': inputValue.trim(),
      'data/category': categoryInput.trim(),
      'turn': gData.guesserId
    });
    setInputValue('');
    setCategoryInput('');
  };

  const handleAsk = () => {
    if (!inputValue.trim()) return;
    const q = inputValue.trim();
    
    if (gData.secretSubject && checkAnswer(q, gData.secretSubject)) {
       updateGame({ 
           'winner': gData.guesserId, 
           'winnerName': 'Guesser', 
           'status': 'finished',
           // active remains true to show result
       });
    } else {
       const newLog = gData.log || [];
       newLog.push({ question: q, answer: null });
       updateGame({
         'data/log': newLog,
         'turn': gData.setterId,
         'data/questionsAsked': (gData.questionsAsked || 0) + 1
       });
    }
    setInputValue('');
  };

  const handleAnswer = (idx: number, ans: 'Yes' | 'No' | 'Maybe') => {
    updateGame({
        [`data/log/${idx}/answer`]: ans,
        'turn': gData.guesserId
    });
  };

  const handleClose = () => {
      if (isWinner) {
          // If viewing results, close essentially removes the game
          updateGame({ active: false });
      } else {
          // Just minimize
          onClose();
      }
  };

  return (
    <div className="bg-[#151515] border-t-2 border-[#d500f9] flex flex-col shadow-2xl animate-in slide-in-from-bottom">
      {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
      
      {/* Header */}
      <div className="bg-gradient-to-r from-[#7c4dff] to-[#d500f9] p-2 flex justify-between items-center text-white font-bold text-sm">
        <div className="flex items-center gap-2">
          <span>🎮 KASOTI 20Q</span>
          {gData.questionsAsked !== undefined && <span className="text-xs bg-black/20 px-2 py-0.5 rounded-full">Q: {gData.questionsAsked}</span>}
        </div>
        <div className="flex gap-2">
            <button onClick={() => setShowHelp(true)}><HelpCircle size={16}/></button>
            <button onClick={handleClose}><Minimize2 size={16}/></button>
        </div>
      </div>

      <div className="p-4 flex flex-col gap-3">
        {/* Result Overlay */}
        {isWinner && (
             <div className="bg-black/80 absolute inset-0 z-20 flex flex-col items-center justify-center text-center p-6 animate-in zoom-in">
                 <Trophy size={48} className="text-yellow-500 mb-2"/>
                 <h2 className="text-2xl font-bold text-white mb-1">{game.winnerName} Won!</h2>
                 <p className="text-gray-400 mb-4">The answer was <strong className="text-white">{gData.secretSubject}</strong></p>
                 <button onClick={handleClose} className="bg-[#d500f9] px-6 py-2 rounded-full font-bold text-white shadow-lg hover:bg-[#b500d9]">Close Game</button>
             </div>
        )}

        {/* Status Text / Hint */}
        <div className="text-[#d500f9] font-semibold text-center text-sm flex flex-col gap-1">
          {!gData.secretSubject ? (
             isSetter ? "Set the Secret Subject & Category" : "Opponent is choosing a subject..."
          ) : (
             <>
                 <span className="flex items-center justify-center gap-2 text-xs text-gray-400"><HelpCircle size={12}/> Hint: {gData.category}</span>
                 <span>{isMyTurn ? "Your Turn" : "Waiting for opponent..."}</span>
             </>
          )}
        </div>

        {/* Game Log */}
        <div className="bg-[#0a0a0a] h-32 overflow-y-auto p-2 rounded-xl border border-gray-800 space-y-2">
           {gData.log?.map((l: any, i: number) => (
             <div key={i} className={`text-xs p-2 rounded-lg border-l-2 ${l.answer === 'Yes' ? 'border-green-500 bg-green-900/10' : 'border-gray-600 bg-[#222]'}`}>
               <div className="text-gray-300"><strong className="text-[#d500f9]">Q{i+1}:</strong> {l.question}</div>
               <div className="mt-1 text-gray-400">
                 <strong className="text-gray-500">A:</strong> {l.answer || '...'}
                 {!l.answer && isSetter && isMyTurn && i === (gData.log || []).length - 1 && (
                   <div className="flex gap-2 mt-2">
                     {['Yes', 'No', 'Maybe'].map((opt) => (
                       <button 
                        key={opt}
                        onClick={() => handleAnswer(i, opt as any)}
                        className="bg-[#d500f9] hover:bg-[#b500d9] text-white px-3 py-1 rounded text-xs transition-colors"
                       >
                         {opt}
                       </button>
                     ))}
                   </div>
                 )}
               </div>
             </div>
           ))}
           <div ref={logEndRef} />
        </div>

        {/* Input Area */}
        {!isWinner && (
          <div className="flex flex-col gap-2">
            {!gData.secretSubject && isSetter && (
               <div className="flex flex-col gap-2">
                   <input 
                      type="text" 
                      value={categoryInput}
                      onChange={(e) => setCategoryInput(e.target.value)}
                      placeholder="Category (e.g. Movie, Animal...)"
                      className="bg-[#222] border border-[#444] text-white p-2 rounded-xl outline-none focus:border-[#d500f9] text-sm"
                   />
                   <div className="flex gap-2">
                       <input 
                          type="text" 
                          value={inputValue}
                          onChange={(e) => setInputValue(e.target.value)}
                          placeholder="Secret Word (e.g. Iron Man)"
                          className="flex-1 bg-[#222] border border-[#444] text-white p-2 rounded-xl outline-none focus:border-[#d500f9] text-sm"
                        />
                       <button onClick={handleSetSubject} className="bg-[#d500f9] text-white p-2 rounded-xl hover:bg-[#b500d9]"><Send size={18}/></button>
                   </div>
               </div>
            )}
            
            {gData.secretSubject && !isSetter && isMyTurn && (
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Ask a question..."
                  className="flex-1 bg-[#222] border border-[#444] text-white p-2 rounded-xl outline-none focus:border-[#d500f9] text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
                />
                <button 
                  onClick={handleAsk}
                  className="bg-[#d500f9] text-white p-2 rounded-xl hover:bg-[#b500d9] transition-transform active:scale-95"
                >
                  <Send size={18} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
