
import React, { useState, useEffect } from 'react';
import { GameSession, User } from '../types';
import { Trophy, HelpCircle, Send, Minimize2 } from 'lucide-react';

interface EmojiRiddleProps {
  game: GameSession;
  currentUser: User;
  onClose: () => void;
  updateGame: (updates: any) => void;
}

const HelpModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
    <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-6 animate-in fade-in" onClick={onClose}>
        <div className="bg-[#1a1a1a] border border-white/20 p-6 rounded-2xl max-w-sm w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><HelpCircle/> Emoji Riddle Rules</h3>
            <p className="text-gray-300 text-sm whitespace-pre-line leading-relaxed">
                1. Setter creates a secret phrase (e.g. "Batman").
                2. Setter chooses Emojis to describe it (e.g. 🦇🦸‍♂️).
                3. Guesser must guess the exact phrase!
            </p>
            <button onClick={onClose} className="mt-6 w-full bg-white/10 hover:bg-white/20 py-2 rounded-lg font-bold text-white">Got it</button>
        </div>
    </div>
);

export const EmojiRiddle: React.FC<EmojiRiddleProps> = ({ game, currentUser, onClose, updateGame }) => {
    const [secret, setSecret] = useState('');
    const [emojis, setEmojis] = useState('');
    const [guess, setGuess] = useState('');
    const [showHelp, setShowHelp] = useState(false);

    const gData = game.data || {};
    const isSetter = gData.setterId === currentUser.uid;
    const isMyTurn = game.turn === currentUser.uid;
    const isWinner = !!game.winner;

    const handleSetRiddle = () => {
        if (!secret.trim() || !emojis.trim()) return;
        updateGame({
            'data/secret': secret.trim(),
            'data/emojis': emojis.trim(),
            'turn': gData.guesserId
        });
    };

    const handleGuess = () => {
        if (!guess.trim()) return;
        
        // Exact case-insensitive match
        if (guess.trim().toLowerCase() === gData.secret.toLowerCase()) {
            updateGame({
                winner: currentUser.uid,
                winnerName: currentUser.name,
                status: 'finished'
            });
        } else {
            const newLog = gData.attempts || [];
            newLog.push({ text: guess.trim(), user: currentUser.name });
            updateGame({
                'data/attempts': newLog,
                'turn': gData.setterId // Pass turn back to setter? Or keep it guesser's turn? Let's keep it guesser's turn for rapid fire, but maybe setter can give hint.
                // Actually, let's keep it simpler: Guesser guesses, if wrong, just log it.
            });
        }
        setGuess('');
    };

    const handleClose = () => {
        if(isWinner) updateGame({ active: false });
        else onClose();
    };

    if (!game.active) return null;

    return (
        <div className="bg-[#151515] border-t-2 border-orange-500 flex flex-col shadow-2xl animate-in slide-in-from-bottom">
            {showHelp && <HelpModal onClose={() => setShowHelp(false)} />}
            <div className="bg-gradient-to-r from-orange-600 to-yellow-600 p-2 flex justify-between items-center text-white font-bold text-sm">
                <div className="flex items-center gap-2">
                    <span>🧩 EMOJI RIDDLE</span>
                </div>
                <div className="flex gap-2">
                    <button onClick={() => setShowHelp(true)}><HelpCircle size={16}/></button>
                    <button onClick={handleClose}><Minimize2 size={16}/></button>
                </div>
            </div>

            <div className="p-4 flex flex-col gap-3">
                {isWinner && (
                    <div className="bg-black/80 absolute inset-0 z-20 flex flex-col items-center justify-center text-center p-6 animate-in zoom-in">
                        <Trophy size={48} className="text-yellow-500 mb-2"/>
                        <h2 className="text-2xl font-bold text-white mb-1">{game.winnerName} Solved it!</h2>
                        <p className="text-gray-400 mb-4">Answer: <strong className="text-white">{gData.secret}</strong></p>
                        <button onClick={handleClose} className="bg-orange-500 px-6 py-2 rounded-full font-bold text-white">Close</button>
                    </div>
                )}

                {/* Setup Phase */}
                {!gData.secret && isSetter && (
                    <div className="flex flex-col gap-2">
                        <p className="text-orange-400 text-xs font-bold text-center">Set the Riddle</p>
                        <input 
                            value={secret} 
                            onChange={e => setSecret(e.target.value)} 
                            placeholder="Secret Phrase (e.g. Harry Potter)"
                            className="bg-[#222] border border-white/10 p-2 rounded text-white text-sm outline-none focus:border-orange-500"
                        />
                        <input 
                            value={emojis} 
                            onChange={e => setEmojis(e.target.value)} 
                            placeholder="Emojis (e.g. ⚡🧙‍♂️👓)"
                            className="bg-[#222] border border-white/10 p-2 rounded text-white text-sm outline-none focus:border-orange-500"
                        />
                        <button onClick={handleSetRiddle} className="bg-orange-600 text-white p-2 rounded font-bold hover:bg-orange-500">Start Game</button>
                    </div>
                )}
                {!gData.secret && !isSetter && (
                    <p className="text-gray-500 text-center text-sm animate-pulse">Opponent is creating a riddle...</p>
                )}

                {/* Guessing Phase */}
                {gData.secret && (
                    <>
                        <div className="text-center">
                            <div className="text-4xl mb-2 animate-bounce">{gData.emojis}</div>
                            <div className="flex gap-1 justify-center">
                                {gData.secret.split('').map((c: string, i: number) => (
                                    <span key={i} className="w-4 h-6 border-b border-gray-600 text-center text-gray-400 text-xs">
                                        {c === ' ' ? '' : (gData.revealed && gData.revealed.includes(i) ? c : '?')}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Logs */}
                        <div className="bg-black/30 h-24 overflow-y-auto p-2 rounded border border-white/5 space-y-1">
                            {gData.attempts?.map((a: any, i: number) => (
                                <div key={i} className="text-xs text-gray-400">
                                    <span className="font-bold text-orange-400">{a.user}:</span> {a.text}
                                </div>
                            ))}
                        </div>

                        {!isSetter && !isWinner && (
                            <div className="flex gap-2">
                                <input 
                                    value={guess} 
                                    onChange={e => setGuess(e.target.value)} 
                                    placeholder="Guess the phrase..."
                                    className="flex-1 bg-[#222] border border-white/10 p-2 rounded text-white text-sm outline-none focus:border-orange-500"
                                    onKeyDown={e => e.key === 'Enter' && handleGuess()}
                                />
                                <button onClick={handleGuess} className="bg-orange-600 text-white p-2 rounded hover:bg-orange-500"><Send size={18}/></button>
                            </div>
                        )}
                        {isSetter && !isWinner && <p className="text-center text-xs text-gray-500">Waiting for them to guess...</p>}
                    </>
                )}
            </div>
        </div>
    );
};
