
import React, { useState, useEffect, useRef } from 'react';
import { GameSession, User } from '../types';
import { db } from '../services/firebase';
import { Trophy, Circle, X, Keyboard, Zap, Target, Crosshair, Ship, Waves, Type, Send, Flame, Grid, Crown, CircleDot, HelpCircle } from 'lucide-react';

interface MPGameProps {
  game: GameSession;
  currentUser: User;
  onClose: () => void;
  updateGame: (updates: any) => void;
}

const updateLeaderboard = (gameType: string, winnerId: string, p1: string, p2: string, p1Name?: string, p2Name?: string) => {
      // Helper to update individual score
      const updateScore = (uid: string, delta: number, name: string) => {
          // Fetch current user avatar first to ensure we save it
          db.ref(`users/${uid}`).once('value', snapshot => {
              const userData = snapshot.val();
              const avatar = userData?.avatarURL || `https://api.dicebear.com/7.x/initials/svg?seed=${name}`;
              
              db.ref(`leaderboards/${gameType}/${uid}`).transaction((current) => {
                 if (!current) {
                     return { score: Math.max(0, delta), name: name || "Player", avatar: avatar };
                 }
                 return { 
                     ...current, 
                     score: Math.max(0, (current.score || 0) + delta), 
                     name: name || current.name,
                     avatar: current.avatar || avatar // Keep existing or set new
                 };
              });
          });
      };

      if (winnerId === 'draw') {
          updateScore(p1, 1, p1Name || "Player");
          updateScore(p2, 1, p2Name || "Player");
      } else {
          updateScore(winnerId, 2, winnerId === p1 ? (p1Name || "Player") : (p2Name || "Player"));
          const loserId = winnerId === p1 ? p2 : p1;
          const loserName = winnerId === p1 ? (p2Name || "Player") : (p1Name || "Player");
          updateScore(loserId, -1, loserName);
      }
};

const HelpModal: React.FC<{ onClose: () => void, rules: string }> = ({ onClose, rules }) => (
    <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-6 animate-in fade-in" onClick={onClose}>
        <div className="bg-[#1a1a1a] border border-white/20 p-6 rounded-2xl max-w-sm w-full shadow-2xl relative" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><HelpCircle/> How to Play</h3>
            <p className="text-gray-300 text-sm whitespace-pre-line leading-relaxed">{rules}</p>
            <button onClick={onClose} className="mt-6 w-full bg-white/10 hover:bg-white/20 py-2 rounded-lg font-bold text-white">Got it</button>
        </div>
    </div>
);

// --- GAME: SPEED TYPER (Neon Type) ---
export const NeonType: React.FC<MPGameProps> = ({ game, currentUser, onClose, updateGame }) => {
    const [input, setInput] = useState('');
    const [startTime, setStartTime] = useState<number>(0);
    const [wpm, setWpm] = useState(0);
    const [showHelp, setShowHelp] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const isP1 = currentUser.uid === game.players.p1;
    const myRole = isP1 ? 'p1' : 'p2';
    const oppRole = isP1 ? 'p2' : 'p1';

    const targetText = game.data?.text || "Error loading text.";
    const myProgress = game.data?.[myRole]?.progress || 0;
    const oppProgress = game.data?.[oppRole]?.progress || 0;
    
    useEffect(() => {
        if (!game.data?.startTime) {
            if (isP1) {
                updateGame({ 'data/startTime': Date.now() });
            }
        } else {
            setStartTime(game.data.startTime);
        }
    }, [game.data?.startTime, isP1]);

    useEffect(() => {
        if (!game.winner) inputRef.current?.focus();
    }, [game.winner]);

    useEffect(() => {
        if (startTime > 0 && input.length > 0 && !game.winner) {
            const now = Date.now();
            const minutes = (now - startTime) / 60000;
            const words = input.length / 5;
            const currentWpm = Math.floor(words / minutes);
            setWpm(currentWpm);
            if (input.length % 5 === 0) db.ref(`chats/${game.data.matchId}/game/data/${myRole}`).update({ wpm: currentWpm });
        }
    }, [input, startTime, game.winner]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (game.winner) return;
        const val = e.target.value;
        if (targetText.startsWith(val)) {
            setInput(val);
            db.ref(`chats/${game.data.matchId}/game/data/${myRole}`).update({ progress: val.length });
            if (val.length === targetText.length) {
                const winnerId = currentUser.uid;
                const winnerName = currentUser.name;
                updateGame({ winner: winnerId, winnerName: winnerName, status: 'finished', 'data/endTime': Date.now() });
                updateLeaderboard('neontype', winnerId, game.players.p1, game.players.p2!, game.players.p1Name, game.players.p2Name);
            }
        }
    };

    const renderText = () => {
        const typed = targetText.slice(0, input.length);
        const remaining = targetText.slice(input.length);
        const nextChar = remaining.charAt(0);
        const rest = remaining.slice(1);
        return (
            <div className="font-mono text-lg md:text-xl leading-relaxed break-words bg-black/40 p-6 rounded-2xl border border-white/10 shadow-inner relative overflow-hidden">
                <span className="text-green-400 drop-shadow-[0_0_8px_rgba(74,222,128,0.5)]">{typed}</span>
                <span className="text-yellow-400 bg-white/20 underline decoration-2 underline-offset-4 animate-pulse">{nextChar}</span>
                <span className="text-gray-500">{rest}</span>
            </div>
        );
    };

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] relative w-full overflow-hidden font-['Montserrat']">
            {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Type the text exactly as shown to race your opponent.\n\n- Speed and accuracy count.\n- First to finish wins." />}
            <div className="bg-[#111] p-4 flex justify-between items-center border-b border-white/10 shadow-lg relative z-20">
                 <div className="flex items-center gap-3"><Keyboard className="text-cyan-400" size={24}/><div><h2 className="text-white font-bold leading-none text-lg">Speed Typer</h2><p className="text-[10px] text-gray-400 mt-1">First to finish wins</p></div></div>
                 <div className="flex items-center gap-4">
                     <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button>
                     <div className="bg-cyan-900/30 px-3 py-1 rounded-full border border-cyan-500/30 flex items-center gap-2"><Zap size={14} className="text-cyan-400 fill-cyan-400"/><span className="font-mono font-bold text-cyan-200">{wpm} WPM</span></div>
                     <button onClick={onClose} className="bg-white/10 p-2 rounded-full hover:bg-white/20 transition-colors text-gray-300 hover:text-white"><X size={20}/></button>
                 </div>
            </div>
            <div className="flex-1 flex flex-col justify-center max-w-3xl mx-auto w-full p-6 gap-8 relative z-10">
                <div className="space-y-2">
                    <div className="flex justify-between items-end text-sm"><span className="text-red-400 font-bold flex items-center gap-2"><Circle size={8} className="fill-red-500 text-red-500 animate-pulse"/> {isP1 ? game.players.p2Name : game.players.p1Name}</span><span className="font-mono text-gray-500">{Math.floor((oppProgress / targetText.length) * 100)}%</span></div>
                    <div className="h-3 bg-gray-800 rounded-full overflow-hidden border border-white/5"><div className="h-full bg-gradient-to-r from-red-600 to-orange-500 transition-all duration-300 ease-out shadow-[0_0_10px_rgba(239,68,68,0.5)]" style={{ width: `${(oppProgress / targetText.length) * 100}%` }}/></div>
                </div>
                {renderText()}
                <div className="space-y-2">
                    <div className="flex justify-between items-end text-sm"><span className="text-cyan-400 font-bold flex items-center gap-2"><Circle size={8} className="fill-cyan-500 text-cyan-500"/> You</span><span className="font-mono text-gray-500">{Math.floor((input.length / targetText.length) * 100)}%</span></div>
                    <div className="h-4 bg-gray-800 rounded-full overflow-hidden border border-white/5"><div className="h-full bg-gradient-to-r from-cyan-600 to-blue-500 transition-all duration-100 ease-linear shadow-[0_0_15px_rgba(6,182,212,0.6)]" style={{ width: `${(input.length / targetText.length) * 100}%` }}/></div>
                </div>
                <input ref={inputRef} type="text" value={input} onChange={handleChange} className="opacity-0 absolute inset-0 cursor-default" autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck="false"/>
            </div>
            {game.winner && <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-black/90 backdrop-blur-md animate-in zoom-in"><Trophy size={80} className={`mb-6 ${game.winner === currentUser.uid ? 'text-yellow-400' : 'text-gray-600'}`}/><h2 className="text-5xl font-black text-white mb-2 italic tracking-tighter uppercase">{game.winner === currentUser.uid ? 'VICTORY' : 'DEFEAT'}</h2><p className="text-gray-400 mb-8 font-mono text-sm">{game.winnerName} finished first!</p><button onClick={onClose} className="bg-white/10 border border-white/20 hover:bg-white/20 px-8 py-3 rounded-full font-bold text-white shadow-lg transition-all hover:scale-105">Close Game</button></div>}
        </div>
    );
};

// --- GAME: CYBER FLEET (Battleship Simplified) ---
export const CyberFleet: React.FC<MPGameProps> = ({ game, currentUser, onClose, updateGame }) => {
    const SHIPS_COUNT = 3;
    const isP1 = currentUser.uid === game.players.p1;
    const myRole = isP1 ? 'p1' : 'p2';
    const oppRole = isP1 ? 'p2' : 'p1';
    const [showHelp, setShowHelp] = useState(false);
    
    const myBoard = game.data?.[myRole]?.board || Array(25).fill(0);
    const myShots = game.data?.[myRole]?.shots || Array(25).fill(0);
    const shipsPlaced = myBoard.filter((x: number) => x === 1).length;
    const setupPhase = shipsPlaced < SHIPS_COUNT;
    const myTurn = game.status === 'playing' && game.turn === currentUser.uid;

    const handleCellClick = (index: number, type: 'setup' | 'attack') => {
        if (game.winner) return;
        if (type === 'setup' && setupPhase) {
            if (myBoard[index] === 1) return;
            const newBoard = [...myBoard];
            newBoard[index] = 1;
            const updates: any = { [`data/${myRole}/board`]: newBoard };
            if (shipsPlaced + 1 === SHIPS_COUNT) {
                 const oppBoard = game.data?.[oppRole]?.board;
                 if (oppBoard && oppBoard.filter((x: number) => x === 1).length === SHIPS_COUNT) {
                     updates.status = 'playing';
                     updates.turn = game.players.p1;
                 }
            }
            updateGame(updates);
        } else if (type === 'attack' && !setupPhase && game.status === 'playing' && myTurn) {
            if (myShots[index] !== 0) return;
            const oppBoard = game.data?.[oppRole]?.board;
            const isHit = oppBoard[index] === 1;
            const newShots = [...myShots];
            newShots[index] = isHit ? 3 : 2;
            const updates: any = { [`data/${myRole}/shots`]: newShots, turn: game.players.p1 === currentUser.uid ? game.players.p2 : game.players.p1 };
            if (newShots.filter((x: number) => x === 3).length === SHIPS_COUNT) {
                updates.winner = currentUser.uid;
                updates.winnerName = currentUser.name;
                updates.status = 'finished';
                updateLeaderboard('battleship', currentUser.uid, game.players.p1, game.players.p2!, game.players.p1Name, game.players.p2Name);
            }
            updateGame(updates);
        }
    };

    const renderCell = (index: number, type: 'setup' | 'attack', val: number) => {
        let content = null;
        let bg = 'bg-[#1a1a1a]';
        if (type === 'setup') {
            if (val === 1) { bg = 'bg-blue-600 shadow-[0_0_10px_#2563eb]'; content = <Ship size={16} className="text-white"/>; }
            const enemyShot = game.data?.[oppRole]?.shots?.[index];
            if (enemyShot === 2) { content = <X size={16} className="text-gray-500"/>; }
            if (enemyShot === 3) { bg = 'bg-red-600 animate-pulse'; content = <Flame size={16} className="text-white"/>; }
        } else {
            if (val === 2) { content = <Waves size={16} className="text-blue-300"/>; }
            if (val === 3) { bg = 'bg-red-600 shadow-[0_0_10px_#dc2626]'; content = <Target size={16} className="text-white animate-bounce"/>; }
        }
        return <div key={index} onClick={() => handleCellClick(index, type)} className={`w-full aspect-square rounded-lg border border-white/10 flex items-center justify-center cursor-pointer hover:bg-white/5 transition-all ${bg}`}>{content}</div>;
    };

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] relative w-full overflow-hidden font-['Montserrat']">
            {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="1. Place 3 ships on your board.\n2. Take turns guessing enemy locations.\n3. Hit all enemy ships to win." />}
            <div className="bg-[#111] p-4 flex justify-between items-center border-b border-white/10 shadow-lg relative z-20">
                <div className="flex items-center gap-3"><Crosshair className="text-red-500" size={24}/><div><h2 className="text-white font-bold leading-none text-lg">Battleship</h2><p className="text-[10px] text-gray-400 mt-1">{setupPhase ? 'DEPLOY SHIPS' : (myTurn ? 'YOUR TURN' : 'ENEMY TURN')}</p></div></div>
                <div className="flex gap-2">
                    <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button>
                    <button onClick={onClose} className="bg-white/10 p-2 rounded-full hover:bg-white/20 transition-colors text-gray-300 hover:text-white"><X size={20}/></button>
                </div>
            </div>
            <div className="flex-1 p-6 flex flex-col items-center justify-center gap-8 overflow-y-auto">
                {!setupPhase && <div className="w-full max-w-xs"><div className="flex justify-between text-xs font-bold text-gray-400 mb-2"><span className="flex items-center gap-1"><Target size={12}/> RADAR (ATTACK)</span><span className={myTurn ? "text-green-400 animate-pulse" : "text-gray-600"}>{myTurn ? "FIRE AT WILL" : "WAITING..."}</span></div><div className="grid grid-cols-5 gap-2">{myShots.map((val: number, i: number) => renderCell(i, 'attack', val))}</div></div>}
                <div className="w-full max-w-xs"><div className="flex justify-between text-xs font-bold text-gray-400 mb-2"><span className="flex items-center gap-1"><Ship size={12}/> FLEET (DEFEND)</span><span className="text-blue-400">{shipsPlaced}/{SHIPS_COUNT} DEPLOYED</span></div><div className={`grid grid-cols-5 gap-2 ${setupPhase ? 'ring-2 ring-blue-500/50 p-2 rounded-xl' : ''}`}>{myBoard.map((val: number, i: number) => renderCell(i, 'setup', val))}</div></div>
            </div>
             {game.winner && <div className="absolute inset-0 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center animate-in zoom-in z-30"><Trophy size={80} className="text-yellow-500 mb-6 drop-shadow-lg"/><h2 className="text-3xl font-bold mb-2 text-white">{game.winnerName} Won!</h2><button onClick={onClose} className="mt-6 bg-purple-600 hover:bg-purple-500 px-8 py-3 rounded-full font-bold text-white shadow-lg transition-transform hover:scale-105">Close Game</button></div>}
        </div>
    );
};

// --- GAME: CODE BREAKER (Wordle Race) ---
export const CodeBreaker: React.FC<MPGameProps> = ({ game, currentUser, onClose, updateGame }) => {
    const WORDS = ["CYBER", "NEON", "GLITCH", "LASER", "ROBOT", "SPACE", "ALIEN", "MATRIX", "POWER", "FLASH"];
    const seed = game.data.matchId.split('').reduce((a: number,b: string) => a + b.charCodeAt(0), 0);
    const SECRET = WORDS[seed % WORDS.length];
    const [guess, setGuess] = useState('');
    const [history, setHistory] = useState<{word: string, result: string[]}[]>([]); 
    const [showHelp, setShowHelp] = useState(false);
    const isP1 = currentUser.uid === game.players.p1;
    const myRole = isP1 ? 'p1' : 'p2';
    
    useEffect(() => { if(history.length > 0) db.ref(`chats/${game.data.matchId}/game/data/${myRole}/attempts`).set(history.length); }, [history]);

    const checkWord = () => {
        if (guess.length !== SECRET.length || game.winner) return;
        const result = Array(SECRET.length).fill('X');
        const secretArr = SECRET.split('');
        const guessArr = guess.toUpperCase().split('');
        guessArr.forEach((char, i) => { if (char === secretArr[i]) { result[i] = 'G'; secretArr[i] = '_'; } });
        guessArr.forEach((char, i) => { if (result[i] !== 'G') { const idx = secretArr.indexOf(char); if (idx !== -1) { result[i] = 'Y'; secretArr[idx] = '_'; } } });
        setHistory([...history, { word: guess.toUpperCase(), result }]);
        setGuess('');
        if (result.every((r: string) => r === 'G')) {
            updateGame({ winner: currentUser.uid, winnerName: currentUser.name, status: 'finished' });
            updateLeaderboard('codebreaker', currentUser.uid, game.players.p1, game.players.p2!, game.players.p1Name, game.players.p2Name);
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#0a0a0a] relative w-full overflow-hidden font-['Montserrat']">
            {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Guess the 5-letter code.\n\n- Green: Correct letter, correct spot.\n- Yellow: Correct letter, wrong spot.\n- Gray: Wrong letter." />}
            <div className="bg-[#111] p-4 flex justify-between items-center border-b border-white/10 shadow-lg relative z-20">
                <div className="flex items-center gap-3"><Type className="text-green-500" size={24}/><div><h2 className="text-white font-bold leading-none text-lg">Code Breaker</h2><p className="text-[10px] text-gray-400 mt-1">Guess the {SECRET.length}-letter password</p></div></div>
                <div className="flex gap-2">
                    <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button>
                    <button onClick={onClose} className="bg-white/10 p-2 rounded-full hover:bg-white/20 transition-colors text-gray-300 hover:text-white"><X size={20}/></button>
                </div>
            </div>
            <div className="flex-1 flex flex-col items-center p-6 gap-4 overflow-y-auto">
                <div className="flex flex-col gap-2 w-full max-w-xs">
                    {history.map((h, i) => <div key={i} className="flex gap-2 justify-center">{h.word.split('').map((char, j) => <div key={j} className={`w-10 h-10 flex items-center justify-center font-bold text-white rounded border border-white/10 ${h.result[j] === 'G' ? 'bg-green-600' : (h.result[j] === 'Y' ? 'bg-yellow-600' : 'bg-[#222]')}`}>{char}</div>)}</div>)}
                    {!game.winner && <div className="flex gap-2 justify-center">{Array(SECRET.length).fill(0).map((_, i) => <div key={i} className="w-10 h-10 border-2 border-gray-700 rounded flex items-center justify-center text-white font-bold uppercase">{guess[i] || ''}</div>)}</div>}
                </div>
            </div>
            {!game.winner && <div className="p-4 bg-[#111] border-t border-white/10"><div className="flex gap-2 max-w-sm mx-auto"><input value={guess} onChange={(e) => setGuess(e.target.value.toUpperCase().slice(0, SECRET.length))} className="flex-1 bg-black/50 border border-white/20 p-3 rounded-xl text-white font-mono tracking-widest text-center uppercase outline-none focus:border-green-500" placeholder="TYPE CODE"/><button disabled={guess.length !== SECRET.length} onClick={checkWord} className="bg-green-600 disabled:opacity-50 disabled:bg-gray-700 text-white p-3 rounded-xl font-bold"><Send size={20}/></button></div></div>}
             {game.winner && <div className="absolute inset-0 bg-black/90 backdrop-blur-sm flex flex-col items-center justify-center animate-in zoom-in z-30"><Trophy size={80} className="text-yellow-500 mb-6 drop-shadow-lg"/><h2 className="text-3xl font-bold mb-2 text-white">{game.winnerName} Won!</h2><p className="text-gray-400 font-mono mb-6">Code: {SECRET}</p><button onClick={onClose} className="bg-purple-600 hover:bg-purple-500 px-8 py-3 rounded-full font-bold text-white shadow-lg transition-transform hover:scale-105">Close Game</button></div>}
        </div>
    );
}

// --- GAME: CONNECT 4 ---
export const NeonDrop: React.FC<MPGameProps> = ({ game, currentUser, onClose, updateGame }) => {
    const ROWS = 6;
    const COLS = 7;
    const rawGrid = game.data?.grid || {};
    const grid = Array.from({length: ROWS*COLS}, (_, i) => rawGrid[i] || null);
    const myTurn = game.turn === currentUser.uid;
    const myColor = currentUser.uid === game.players.p1 ? 'red' : 'yellow';
    const [showHelp, setShowHelp] = useState(false);

    const handleDrop = (col: number) => {
        if (!myTurn || game.winner) return;
        let index = -1;
        for (let r = ROWS - 1; r >= 0; r--) {
            const i = r * COLS + col;
            if (!grid[i]) { index = i; break; }
        }
        if (index !== -1) {
            const newGrid = [...grid];
            newGrid[index] = myColor;
            const win = checkWin(newGrid, myColor);
            const nextTurn = game.players.p1 === currentUser.uid ? game.players.p2 : game.players.p1;
            const updates: any = { 'data/grid': newGrid, 'turn': nextTurn };
            if (win) {
                updates.winner = currentUser.uid; updates.winnerName = currentUser.name; updates.status = 'finished';
                updateLeaderboard('connect4', currentUser.uid, game.players.p1, game.players.p2!, game.players.p1Name, game.players.p2Name);
            } else if (!newGrid.includes(null)) {
                updates.winner = 'draw'; updates.status = 'finished';
                updateLeaderboard('connect4', 'draw', game.players.p1, game.players.p2!, game.players.p1Name, game.players.p2Name);
            }
            updateGame(updates);
        }
    };

    const checkWin = (g: any[], player: string) => {
        for (let r = 0; r < ROWS; r++) { for (let c = 0; c <= COLS - 4; c++) { if (g[r*COLS+c] === player && g[r*COLS+c+1] === player && g[r*COLS+c+2] === player && g[r*COLS+c+3] === player) return true; } }
        for (let r = 0; r <= ROWS - 4; r++) { for (let c = 0; c < COLS; c++) { if (g[r*COLS+c] === player && g[(r+1)*COLS+c] === player && g[(r+2)*COLS+c] === player && g[(r+3)*COLS+c] === player) return true; } }
        for (let r = 0; r <= ROWS - 4; r++) { for (let c = 0; c <= COLS - 4; c++) { if (g[r*COLS+c] === player && g[(r+1)*COLS+c+1] === player && g[(r+2)*COLS+c+2] === player && g[(r+3)*COLS+c+3] === player) return true; } }
        for (let r = 3; r < ROWS; r++) { for (let c = 0; c <= COLS - 4; c++) { if (g[r*COLS+c] === player && g[(r-1)*COLS+c+1] === player && g[(r-2)*COLS+c+2] === player && g[(r-3)*COLS+c+3] === player) return true; } }
        return false;
    };

    return (
        <div className="flex flex-col h-full bg-[#111] relative font-['Montserrat']">
             {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Connect 4 discs of your color vertically, horizontally, or diagonally to win." />}
             <div className="bg-[#1a1a1a] p-4 flex justify-between items-center border-b border-white/5 shadow-lg relative z-20">
                 <h2 className="text-white font-bold flex items-center gap-2"><CircleDot size={18} className="text-blue-500 fill-blue-500"/> Connect 4</h2>
                 <div className="flex gap-2">
                     <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button>
                     <button onClick={onClose} className="bg-white/10 p-1.5 rounded-full hover:bg-white/20 transition-colors"><X size={20} className="text-gray-300"/></button>
                 </div>
             </div>
             <div className="flex-1 flex flex-col items-center justify-center p-4">
                 <div className="flex justify-between w-full max-w-sm px-4 mb-6">
                     <div className={`flex flex-col items-center gap-1 ${game.turn === game.players.p1 ? 'scale-110 opacity-100' : 'opacity-50'} transition-all`}><div className="w-10 h-10 rounded-full bg-red-500 border-2 border-white/20 shadow-lg flex items-center justify-center"><Circle size={20} className="text-red-900 fill-red-900"/></div><span className="text-xs font-bold text-white">{game.players.p1Name}</span></div>
                     <div className={`flex flex-col items-center gap-1 ${game.turn === game.players.p2 ? 'scale-110 opacity-100' : 'opacity-50'} transition-all`}><div className="w-10 h-10 rounded-full bg-yellow-500 border-2 border-white/20 shadow-lg flex items-center justify-center"><Circle size={20} className="text-yellow-900 fill-yellow-900"/></div><span className="text-xs font-bold text-white">{game.players.p2Name}</span></div>
                 </div>
                 <div className="bg-blue-900 p-4 rounded-xl shadow-[0_0_40px_rgba(30,58,138,0.6)] border border-blue-700 w-full max-w-sm aspect-[7/6]"><div className="grid grid-cols-7 gap-2 h-full">{grid.map((cell: string | null, i: number) => (<div key={i} onClick={() => handleDrop(i % COLS)} className="w-full h-full rounded-full bg-[#050505] flex items-center justify-center cursor-pointer relative overflow-hidden group shadow-inner">{cell && (<div className={`w-full h-full rounded-full animate-in zoom-in-50 duration-300 ${cell === 'red' ? 'bg-red-500 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.5)]' : 'bg-yellow-500 shadow-[inset_0_-2px_4px_rgba(0,0,0,0.5)]'}`}></div>)}{!cell && myTurn && (<div className={`w-full h-full rounded-full opacity-0 group-hover:opacity-20 transition-opacity ${myColor === 'red' ? 'bg-red-500' : 'bg-yellow-500'}`}></div>)}</div>))}</div></div>
                 <p className="mt-8 text-gray-500 text-sm animate-pulse">{myTurn ? "Your Turn" : `Waiting for ${game.turn === game.players.p1 ? game.players.p1Name : game.players.p2Name}...`}</p>
             </div>
             {game.winner && <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in zoom-in z-30"><Trophy size={80} className="text-yellow-500 mb-6 drop-shadow-lg"/><h2 className="text-3xl font-bold mb-2 text-white">{game.winner === 'draw' ? 'Draw!' : `${game.winnerName} Won!`}</h2><button onClick={onClose} className="mt-6 bg-purple-600 hover:bg-purple-500 px-8 py-3 rounded-full font-bold text-white shadow-lg transition-transform hover:scale-105">Close Game</button></div>}
        </div>
    );
};

// --- GAME: MAGMA CONQUEST (Flood) ---
export const MagmaConquest: React.FC<MPGameProps> = ({ game, currentUser, onClose, updateGame }) => {
    // 12x12 Grid. 0-5 colors.
    const COLORS = ['#ef4444', '#f97316', '#eab308', '#ec4899', '#8b5cf6', '#3b82f6'];
    const SIZE = 12;
    const [showHelp, setShowHelp] = useState(false);

    const grid = game.data?.grid || Array.from({ length: SIZE * SIZE }, () => Math.floor(Math.random() * COLORS.length));
    const isP1 = currentUser.uid === game.players.p1;
    const myTurn = game.turn === currentUser.uid;
    const p1Color = grid[0];
    const p2Color = grid[grid.length - 1];

    const handleMove = (colorIndex: number) => {
        if (!myTurn || game.winner) return;
        if (colorIndex === p1Color || colorIndex === p2Color) return;

        const newGrid = [...grid];
        const visited = new Set<number>();
        const myStart = isP1 ? 0 : newGrid.length - 1;
        const myCurrentColor = newGrid[myStart];
        
        // Flood Fill Algorithm
        const queue = [myStart];
        while (queue.length > 0) {
            const idx = queue.shift()!;
            if (visited.has(idx)) continue;
            visited.add(idx);
            newGrid[idx] = colorIndex;

            const neighbors = [];
            const r = Math.floor(idx / SIZE);
            const c = idx % SIZE;
            
            if (r > 0) neighbors.push((r - 1) * SIZE + c);
            if (r < SIZE - 1) neighbors.push((r + 1) * SIZE + c);
            if (c > 0) neighbors.push(r * SIZE + (c - 1));
            if (c < SIZE - 1) neighbors.push(r * SIZE + (c + 1));

            for (const n of neighbors) {
                if (newGrid[n] === myCurrentColor || newGrid[n] === colorIndex) {
                    if (!visited.has(n)) queue.push(n);
                }
            }
        }

        const updates: any = { 'data/grid': newGrid, 'turn': isP1 ? game.players.p2 : game.players.p1 };
        
        // Count territories
        let p1Count = 0;
        let p2Count = 0;
        // Simple BFS to count ownership
        const bfs = (start: number) => {
            const q = [start];
            const seen = new Set<number>([start]);
            const col = newGrid[start];
            let count = 0;
            while(q.length > 0) {
                const i = q.shift()!;
                count++;
                const r = Math.floor(i / SIZE); const c = i % SIZE;
                const nbs = [];
                if (r > 0) nbs.push(i - SIZE); if (r < SIZE - 1) nbs.push(i + SIZE);
                if (c > 0) nbs.push(i - 1); if (c < SIZE - 1) nbs.push(i + 1);
                for(const n of nbs) { if(newGrid[n] === col && !seen.has(n)) { seen.add(n); q.push(n); } }
            }
            return count;
        };

        p1Count = bfs(0);
        p2Count = bfs(newGrid.length - 1);

        if (p1Count + p2Count >= SIZE * SIZE) {
             updates.winner = p1Count > p2Count ? game.players.p1 : game.players.p2;
             updates.winnerName = p1Count > p2Count ? game.players.p1Name : game.players.p2Name;
             updates.status = 'finished';
             updateLeaderboard('magma', updates.winner, game.players.p1, game.players.p2!, game.players.p1Name, game.players.p2Name);
        }

        updateGame(updates);
    };

    return (
        <div className="flex flex-col h-full bg-[#111] relative font-['Montserrat']">
             {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Convert the grid to your color by selecting adjacent colors.\n\n- Start from your corner.\n- Claim more territory than your opponent to win." />}
             <div className="bg-[#1a1a1a] p-4 flex justify-between items-center border-b border-white/5 shadow-lg relative z-20">
                 <h2 className="text-white font-bold flex items-center gap-2"><Flame size={18} className="text-orange-500 fill-orange-500"/> Magma Conquest</h2>
                 <div className="flex gap-2">
                     <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button>
                     <button onClick={onClose} className="bg-white/10 p-1.5 rounded-full hover:bg-white/20 transition-colors"><X size={20} className="text-gray-300"/></button>
                 </div>
             </div>
             <div className="flex-1 flex flex-col items-center justify-center p-4">
                 <div className="flex justify-between w-full max-w-sm mb-4 text-xs font-bold text-white">
                      <span>{game.players.p1Name}</span>
                      <span>{game.players.p2Name}</span>
                 </div>
                 <div className="bg-black p-1 rounded shadow-2xl w-full max-w-sm aspect-square">
                     <div className="grid grid-cols-12 gap-[1px] h-full w-full bg-black border border-white/10">
                         {grid.map((c: number, i: number) => <div key={i} style={{ backgroundColor: COLORS[c] }} className="w-full h-full" />)}
                     </div>
                 </div>
                 <div className="mt-8 flex gap-3">
                     {COLORS.map((col, i) => (
                         <button 
                            key={i} 
                            onClick={() => handleMove(i)} 
                            disabled={!myTurn || i === p1Color || i === p2Color}
                            style={{ backgroundColor: col }}
                            className={`w-10 h-10 rounded-full border-2 transition-transform hover:scale-110 disabled:opacity-20 disabled:scale-100 ${i === (isP1 ? p1Color : p2Color) ? 'border-white' : 'border-transparent'}`}
                         />
                     ))}
                 </div>
                 <p className="mt-4 text-gray-500 text-sm animate-pulse">{myTurn ? "Choose a color to expand" : "Opponent thinking..."}</p>
             </div>
             {game.winner && <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in zoom-in z-30"><Trophy size={80} className="text-yellow-500 mb-6 drop-shadow-lg"/><h2 className="text-3xl font-bold mb-2 text-white">{game.winnerName} Won!</h2><button onClick={onClose} className="mt-6 bg-purple-600 hover:bg-purple-500 px-8 py-3 rounded-full font-bold text-white shadow-lg transition-transform hover:scale-105">Close Game</button></div>}
        </div>
    );
};

// --- GAME: NEON CHECKERS ---
export const NeonCheckers: React.FC<MPGameProps> = ({ game, currentUser, onClose, updateGame }) => {
    // 8x8 Grid. 0:Empty, 1:Red, 2:White, 3:RedKing, 4:WhiteKing
    const grid = game.data?.grid || [
        0,2,0,2,0,2,0,2,
        2,0,2,0,2,0,2,0,
        0,2,0,2,0,2,0,2,
        0,0,0,0,0,0,0,0,
        0,0,0,0,0,0,0,0,
        1,0,1,0,1,0,1,0,
        0,1,0,1,0,1,0,1,
        1,0,1,0,1,0,1,0
    ];
    
    const [selected, setSelected] = useState<number | null>(null);
    const [showHelp, setShowHelp] = useState(false);
    const isP1 = currentUser.uid === game.players.p1;
    const myTurn = game.turn === currentUser.uid;
    const myPiece = isP1 ? 1 : 2;
    const myKing = isP1 ? 3 : 4;

    const getValidMoves = (idx: number, currentGrid: number[]) => {
        const moves: number[] = [];
        const piece = currentGrid[idx];
        const isKing = piece === 3 || piece === 4;
        const row = Math.floor(idx / 8);
        const col = idx % 8;
        
        const directions = [];
        if (piece === 1 || isKing) directions.push([-1, -1], [-1, 1]); // Up
        if (piece === 2 || isKing) directions.push([1, -1], [1, 1]);   // Down

        directions.forEach(([dr, dc]) => {
            const r = row + dr;
            const c = col + dc;
            if (r >= 0 && r < 8 && c >= 0 && c < 8) {
                const target = r * 8 + c;
                if (currentGrid[target] === 0) moves.push(target); // Move
                else if (currentGrid[target] !== piece && currentGrid[target] !== (piece === 1 ? 3 : 4) && currentGrid[target] !== (piece === 2 ? 4 : 3)) {
                   // Jump logic (simple)
                   const jr = r + dr;
                   const jc = c + dc;
                   if (jr >= 0 && jr < 8 && jc >= 0 && jc < 8) {
                       const jumpTarget = jr * 8 + jc;
                       if (currentGrid[jumpTarget] === 0) moves.push(jumpTarget);
                   }
                }
            }
        });
        return moves;
    };

    const handleSelect = (idx: number) => {
        if (!myTurn || game.winner) return;
        if (grid[idx] === myPiece || grid[idx] === myKing) {
            setSelected(idx);
        } else if (selected !== null) {
            const valid = getValidMoves(selected, grid);
            if (valid.includes(idx)) {
                // Execute Move
                const newGrid = [...grid];
                const piece = newGrid[selected];
                newGrid[selected] = 0;
                newGrid[idx] = piece;

                // Capture
                if (Math.abs(idx - selected) > 9) { // Simple check if jumped
                    const mid = (idx + selected) / 2;
                    newGrid[mid] = 0;
                }

                // King Promotion
                if (isP1 && Math.floor(idx / 8) === 0) newGrid[idx] = 3;
                if (!isP1 && Math.floor(idx / 8) === 7) newGrid[idx] = 4;

                // Win Check (Count pieces)
                const p1Count = newGrid.filter(p => p === 1 || p === 3).length;
                const p2Count = newGrid.filter(p => p === 2 || p === 4).length;

                const updates: any = { 'data/grid': newGrid, 'turn': isP1 ? game.players.p2 : game.players.p1 };
                
                if (p1Count === 0 || p2Count === 0) {
                    updates.winner = p1Count > 0 ? game.players.p1 : game.players.p2;
                    updates.winnerName = p1Count > 0 ? game.players.p1Name : game.players.p2Name;
                    updates.status = 'finished';
                    updateLeaderboard('checkers', updates.winner, game.players.p1, game.players.p2!, game.players.p1Name, game.players.p2Name);
                } else {
                    // STALEMATE CHECK
                    // Logic: If next player has pieces but 0 moves, game is drawn (as per user request).
                    // Next player piece ID:
                    const nextPiece = isP1 ? 2 : 1;
                    const nextKing = isP1 ? 4 : 3;
                    
                    let canMove = false;
                    for (let i = 0; i < 64; i++) {
                        if (newGrid[i] === nextPiece || newGrid[i] === nextKing) {
                            if (getValidMoves(i, newGrid).length > 0) {
                                canMove = true;
                                break;
                            }
                        }
                    }
                    
                    if (!canMove) {
                        updates.winner = 'draw';
                        updates.winnerName = 'Stalemate';
                        updates.status = 'finished';
                        updateLeaderboard('checkers', 'draw', game.players.p1, game.players.p2!, game.players.p1Name, game.players.p2Name);
                    }
                }

                updateGame(updates);
                setSelected(null);
            } else {
                setSelected(null); // Deselect
            }
        }
    };

    return (
        <div className="flex flex-col h-full bg-[#111] relative font-['Montserrat']">
             {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Standard Checkers rules apply.\n\n- Move diagonally forward.\n- Jump opponents to capture.\n- Reach the end to become King (move back and forth).\n\nNOTE: If you cannot move, the game is a Draw." />}
             <div className="bg-[#1a1a1a] p-4 flex justify-between items-center border-b border-white/5 shadow-lg relative z-20">
                 <h2 className="text-white font-bold flex items-center gap-2"><Grid size={18} className="text-green-500 fill-green-500"/> Checkers</h2>
                 <div className="flex gap-2">
                     <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button>
                     <button onClick={onClose} className="bg-white/10 p-1.5 rounded-full hover:bg-white/20 transition-colors"><X size={20} className="text-gray-300"/></button>
                 </div>
             </div>
             <div className="flex-1 flex flex-col items-center justify-center p-4">
                 <div className="flex justify-between w-full max-w-sm px-4 mb-4">
                     <span className={`text-xs font-bold ${game.turn === game.players.p1 ? 'text-red-400' : 'text-gray-500'}`}>{game.players.p1Name}</span>
                     <span className={`text-xs font-bold ${game.turn === game.players.p2 ? 'text-white' : 'text-gray-500'}`}>{game.players.p2Name}</span>
                 </div>
                 <div className="w-full max-w-sm aspect-square bg-[#333] border-4 border-[#444] rounded shadow-2xl grid grid-cols-8 grid-rows-8">
                     {grid.map((p: number, i: number) => {
                         const r = Math.floor(i / 8); const c = i % 8;
                         const isDark = (r + c) % 2 === 1;
                         const isValid = selected !== null && getValidMoves(selected, grid).includes(i);
                         return (
                             <div key={i} onClick={() => handleSelect(i)} className={`relative flex items-center justify-center ${isDark ? 'bg-black' : 'bg-[#e5e5e5]'} ${isValid ? 'ring-2 ring-green-500 z-10 cursor-pointer' : ''}`}>
                                 {isValid && <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>}
                                 {p !== 0 && (
                                     <div className={`w-[80%] h-[80%] rounded-full shadow-[0_2px_5px_rgba(0,0,0,0.5)] border-2 ${p === 1 || p === 3 ? 'bg-red-600 border-red-800' : 'bg-white border-gray-300'} ${selected === i ? 'ring-2 ring-yellow-400 scale-110 transition-transform' : ''} flex items-center justify-center`}>
                                         {(p === 3 || p === 4) && <Crown size={12} className={p === 3 ? 'text-red-900' : 'text-gray-500'}/>}
                                     </div>
                                 )}
                             </div>
                         );
                     })}
                 </div>
             </div>
             {game.winner && <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center animate-in zoom-in z-30"><Trophy size={80} className="text-yellow-500 mb-6 drop-shadow-lg"/><h2 className="text-3xl font-bold mb-2 text-white">{game.winner === 'draw' ? 'Draw' : `${game.winnerName} Won!`}</h2><button onClick={onClose} className="mt-6 bg-purple-600 hover:bg-purple-500 px-8 py-3 rounded-full font-bold text-white shadow-lg transition-transform hover:scale-105">Close Game</button></div>}
        </div>
    );
};
