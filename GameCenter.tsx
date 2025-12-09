
import React, { useState, useEffect, useRef } from 'react';
import { User, GameSession } from '../types';
import firebase from 'firebase/compat/app';
import { db } from '../services/firebase';
import { 
    ArrowLeft, Play, RotateCcw, Trophy, Brain, Square, Flame, 
    Swords, Zap, Crosshair, Users, Rocket, 
    Grid, CircleDot, Feather, Activity, Crown, Star, Keyboard, Sparkles, HelpCircle, Type, AlertCircle, BarChart2, ChevronRight, Globe
} from 'lucide-react';

interface GameCenterProps {
    currentUser: User;
    onBack: () => void;
    onStartGlobalGame?: (matchId: string) => void;
}

// --- HELPER: Save High Score (Global & Personal) ---
const saveHighScore = (user: User, gameId: string, score: number) => {
    const userScoreRef = db.ref(`users/${user.uid}/scores/${gameId}`);
    userScoreRef.transaction((currentBest) => {
        return (currentBest || 0) < score ? score : currentBest;
    });

    const globalRef = db.ref(`leaderboards/${gameId}/${user.uid}`);
    globalRef.transaction((current) => {
        if (!current || current.score < score) {
            return {
                name: user.name,
                score: score,
                avatar: user.avatarURL || `https://api.dicebear.com/7.x/initials/svg?seed=${user.name}`
            };
        }
        return current;
    });
};

const HelpModal: React.FC<{ onClose: () => void, rules: string }> = ({ onClose, rules }) => (
    <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center p-6 animate-in fade-in" onClick={onClose}>
        <div className="bg-[#1a1a1a] border border-cyan-500/30 p-6 rounded-2xl max-w-sm w-full shadow-[0_0_30px_rgba(6,182,212,0.15)] relative" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><HelpCircle className="text-cyan-400"/> How to Play</h3>
            <p className="text-gray-300 text-sm whitespace-pre-line leading-relaxed">{rules}</p>
            <button onClick={onClose} className="mt-6 w-full bg-cyan-900/30 border border-cyan-500/50 hover:bg-cyan-800/50 py-2 rounded-lg font-bold text-cyan-100 transition-colors">Got it</button>
        </div>
    </div>
);

// --- LEADERBOARD COMPONENT ---
const LeaderboardModal: React.FC<{ gameId: string, gameName: string, currentUser: User, onClose: () => void }> = ({ gameId, gameName, currentUser, onClose }) => {
    const [entries, setEntries] = useState<{uid: string, name: string, score: number, avatar: string}[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const ref = db.ref(`leaderboards/${gameId}`).orderByChild('score').limitToLast(50);
        ref.once('value', snapshot => {
            const data: any[] = [];
            snapshot.forEach(child => {
                data.unshift({ uid: child.key, ...child.val() }); // Unshift to reverse (Desc)
            });
            setEntries(data);
            setLoading(false);
        });
    }, [gameId]);

    const myEntryIndex = entries.findIndex(e => e.uid === currentUser.uid);
    const myRank = myEntryIndex !== -1 ? myEntryIndex + 1 : '-';
    const myScore = myEntryIndex !== -1 ? entries[myEntryIndex].score : 0;

    return (
        <div className="absolute inset-0 z-[60] bg-[#050505] flex flex-col font-['Montserrat'] animate-in slide-in-from-right">
            {/* Header */}
            <div className="p-4 bg-[#111] border-b border-white/10 flex items-center gap-3 shadow-xl z-10">
                <button onClick={onClose} className="bg-white/5 p-2 rounded-full hover:bg-white/10 text-white"><ArrowLeft size={20}/></button>
                <div className="flex-1">
                    <h2 className="text-lg font-bold text-white uppercase tracking-wider">{gameName}</h2>
                    <p className="text-[10px] text-gray-400">Global Leaderboard</p>
                </div>
                <Trophy className="text-yellow-500 animate-pulse" size={24}/>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 pb-24 relative">
                {loading ? (
                    <div className="flex justify-center mt-10"><div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div></div>
                ) : entries.length === 0 ? (
                    <div className="text-center text-gray-500 mt-20">No scores yet. Be the first!</div>
                ) : (
                    entries.map((entry, index) => {
                        const rank = index + 1;
                        let rankStyle = "bg-[#111] border-white/5 text-white";
                        let rankBadge = <span className="text-gray-500 font-mono w-6 text-center">{rank}</span>;

                        if (rank === 1) {
                            rankStyle = "bg-yellow-900/10 border-yellow-500/50 text-yellow-100 shadow-[0_0_15px_rgba(234,179,8,0.1)]";
                            rankBadge = <Crown size={20} className="text-yellow-400 fill-yellow-400"/>;
                        } else if (rank === 2) {
                            rankStyle = "bg-gray-800/40 border-gray-400/50 text-gray-100";
                            rankBadge = <div className="text-gray-300 font-bold text-lg">2</div>;
                        } else if (rank === 3) {
                            rankStyle = "bg-orange-900/10 border-orange-500/50 text-orange-100";
                            rankBadge = <div className="text-orange-400 font-bold text-lg">3</div>;
                        }

                        return (
                            <div key={entry.uid} className={`flex items-center gap-4 p-3 rounded-xl border ${rankStyle} transition-transform hover:scale-[1.01]`}>
                                <div className="flex items-center justify-center w-8">{rankBadge}</div>
                                <img src={entry.avatar} className="w-10 h-10 rounded-full bg-black/50 border border-white/10" />
                                <div className="flex-1 min-w-0">
                                    <h4 className="font-bold text-sm truncate">{entry.name}</h4>
                                </div>
                                <div className="text-right">
                                    <div className="font-mono font-bold text-sm">{entry.score}</div>
                                    <div className="text-[9px] uppercase opacity-50 font-bold tracking-wider">Points</div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* My Position Sticky Footer */}
            <div className="absolute bottom-0 left-0 right-0 bg-[#151515] border-t-2 border-cyan-500/50 p-4 shadow-[0_-10px_30px_rgba(0,0,0,0.5)] z-20">
                <div className="flex items-center gap-4">
                    <div className="flex flex-col items-center justify-center w-8">
                        <span className="text-cyan-400 font-black text-lg">{myRank}</span>
                        <span className="text-[8px] text-cyan-600 uppercase font-bold">Rank</span>
                    </div>
                    <img src={currentUser.avatarURL} className="w-10 h-10 rounded-full border-2 border-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.3)]" />
                    <div className="flex-1">
                        <h4 className="font-bold text-white text-sm">You</h4>
                        <p className="text-[10px] text-gray-400">{currentUser.name}</p>
                    </div>
                    <div className="text-right">
                        <div className="font-mono font-bold text-xl text-white">{myScore}</div>
                        <div className="text-[9px] text-cyan-500 uppercase font-bold tracking-wider">Score</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// --- GAME LOGIC OMITTED FOR BREVITY, IMPORTING EXACT SAME COMPONENTS ---
const NeonSnake = ({ onBack, currentUser, bestScore }: { onBack: () => void, currentUser: User, bestScore: number }) => { const canvasRef = useRef<HTMLCanvasElement>(null); const [score, setScore] = useState(0); const [gameOver, setGameOver] = useState(false); const [gameStarted, setGameStarted] = useState(false); const [showHelp, setShowHelp] = useState(false); const snake = useRef<{x: number, y: number}[]>([{x: 10, y: 10}]); const food = useRef<{x: number, y: number}>({x: 15, y: 10}); const direction = useRef<{x: number, y: number}>({x: 0, y: 0}); const nextDirection = useRef<{x: number, y: number}>({x: 0, y: 0}); const gameLoopRef = useRef<number>(0); const speedRef = useRef(150); const GRID_SIZE = 20; const TILE_COUNT = 20; const initGame = () => { snake.current = [{x: 10, y: 10}, {x: 10, y: 11}, {x: 10, y: 12}]; direction.current = {x: 0, y: -1}; nextDirection.current = {x: 0, y: -1}; spawnFood(); setScore(0); setGameOver(false); setGameStarted(true); speedRef.current = 150; if (gameLoopRef.current) clearInterval(gameLoopRef.current); gameLoopRef.current = window.setInterval(gameLoop, speedRef.current); }; const spawnFood = () => { let valid = false; while (!valid) { const x = Math.floor(Math.random() * TILE_COUNT); const y = Math.floor(Math.random() * TILE_COUNT); if (!snake.current.some(s => s.x === x && s.y === y)) { food.current = {x, y}; valid = true; } } }; const gameLoop = () => { direction.current = nextDirection.current; const head = { ...snake.current[0] }; head.x += direction.current.x; head.y += direction.current.y; if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) { handleGameOver(); return; } for (let i = 0; i < snake.current.length; i++) { if (head.x === snake.current[i].x && head.y === snake.current[i].y) { handleGameOver(); return; } } snake.current.unshift(head); if (head.x === food.current.x && head.y === food.current.y) { setScore(s => { const newScore = s + 10; if (newScore % 50 === 0) { speedRef.current = Math.max(50, speedRef.current - 10); clearInterval(gameLoopRef.current); gameLoopRef.current = window.setInterval(gameLoop, speedRef.current); } return newScore; }); spawnFood(); } else { snake.current.pop(); } draw(); }; const handleGameOver = () => { clearInterval(gameLoopRef.current); setGameOver(true); setGameStarted(false); saveHighScore(currentUser, 'snake', score); }; const draw = () => { const cvs = canvasRef.current; if (!cvs) return; const ctx = cvs.getContext('2d'); if (!ctx) return; ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, cvs.width, cvs.height); ctx.strokeStyle = '#111'; ctx.lineWidth = 1; for(let i=0; i<TILE_COUNT; i++) { ctx.beginPath(); ctx.moveTo(i*GRID_SIZE, 0); ctx.lineTo(i*GRID_SIZE, cvs.height); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i*GRID_SIZE); ctx.lineTo(cvs.width, i*GRID_SIZE); ctx.stroke(); } ctx.shadowBlur = 15; ctx.shadowColor = '#ec4899'; ctx.fillStyle = '#ec4899'; ctx.beginPath(); ctx.arc(food.current.x * GRID_SIZE + GRID_SIZE/2, food.current.y * GRID_SIZE + GRID_SIZE/2, GRID_SIZE/3, 0, Math.PI*2); ctx.fill(); ctx.shadowBlur = 10; ctx.shadowColor = '#22c55e'; ctx.fillStyle = '#22c55e'; snake.current.forEach((s, i) => { if (i === 0) ctx.fillStyle = '#4ade80'; else ctx.fillStyle = '#22c55e'; ctx.fillRect(s.x * GRID_SIZE + 1, s.y * GRID_SIZE + 1, GRID_SIZE - 2, GRID_SIZE - 2); }); ctx.shadowBlur = 0; }; const handleKeyDown = (e: KeyboardEvent) => { switch(e.key) { case 'ArrowUp': if (direction.current.y === 0) nextDirection.current = {x: 0, y: -1}; break; case 'ArrowDown': if (direction.current.y === 0) nextDirection.current = {x: 0, y: 1}; break; case 'ArrowLeft': if (direction.current.x === 0) nextDirection.current = {x: -1, y: 0}; break; case 'ArrowRight': if (direction.current.x === 0) nextDirection.current = {x: 1, y: 0}; break; } }; const touchStart = useRef({x: 0, y: 0}); const handleTouchStart = (e: React.TouchEvent) => { touchStart.current = {x: e.touches[0].clientX, y: e.touches[0].clientY}; }; const handleTouchEnd = (e: React.TouchEvent) => { const dx = e.changedTouches[0].clientX - touchStart.current.x; const dy = e.changedTouches[0].clientY - touchStart.current.y; if (Math.abs(dx) > Math.abs(dy)) { if (Math.abs(dx) > 30) { if (dx > 0 && direction.current.x === 0) nextDirection.current = {x: 1, y: 0}; else if (dx < 0 && direction.current.x === 0) nextDirection.current = {x: -1, y: 0}; } } else { if (Math.abs(dy) > 30) { if (dy > 0 && direction.current.y === 0) nextDirection.current = {x: 0, y: 1}; else if (dy < 0 && direction.current.y === 0) nextDirection.current = {x: 0, y: -1}; } } }; useEffect(() => { window.addEventListener('keydown', handleKeyDown); setTimeout(draw, 100); return () => { window.removeEventListener('keydown', handleKeyDown); if(gameLoopRef.current) clearInterval(gameLoopRef.current); }; }, []); return ( <div className="flex flex-col h-full bg-[#050505] font-mono overflow-hidden animate-in slide-in-from-right"> {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Swipe to control the snake.\nEat food to grow." />} <div className="p-4 flex justify-between items-center bg-[#111] border-b border-green-900/30 z-10"> <button onClick={onBack}><ArrowLeft className="text-gray-400 hover:text-white" /></button> <div className="text-center"> <h3 className="text-green-400 font-bold text-xl tracking-wider">NEON SNAKE</h3> <div className="flex gap-4 text-xs font-bold justify-center"> <span className="text-white">SCORE: {score}</span> <span className="text-gray-500">BEST: {Math.max(score, bestScore)}</span> </div> </div> <div className="flex gap-2"> <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button> <button onClick={initGame}><RotateCcw className="text-gray-400 hover:text-white" /></button> </div> </div> <div className="flex-1 flex flex-col items-center justify-center p-4 relative" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}> <div className="relative border-2 border-green-900/50 rounded-lg shadow-[0_0_20px_rgba(20,83,45,0.3)] bg-black"> <canvas ref={canvasRef} width={window.innerWidth > 400 ? 400 : 300} height={window.innerWidth > 400 ? 400 : 300} className="block"/> {!gameStarted && !gameOver && ( <div className="absolute inset-0 bg-black/70 flex items-center justify-center backdrop-blur-sm"> <button onClick={initGame} className="px-8 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-full shadow-[0_0_15px_rgba(34,197,94,0.6)]">START GAME</button> </div> )} {gameOver && ( <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center backdrop-blur-sm animate-in zoom-in"> <h2 className="text-4xl font-black text-red-500 mb-2 italic">GAME OVER</h2> <p className="text-white font-mono mb-6 text-xl">Score: {score}</p> <button onClick={initGame} className="px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform">TRY AGAIN</button> </div> )} </div> <p className="mt-6 text-green-700/50 text-xs font-bold tracking-[0.2em]">SWIPE TO CONTROL</p> </div> </div> ); };
const Classic2048 = ({ onBack, currentUser, bestScore }: any) => { const [board, setBoard] = useState<number[]>(Array(16).fill(0)); const [score, setScore] = useState(0); const [gameOver, setGameOver] = useState(false); const [showHelp, setShowHelp] = useState(false); const initGame = () => { const newBoard = Array(16).fill(0); addNewTile(newBoard); addNewTile(newBoard); setBoard(newBoard); setScore(0); setGameOver(false); }; const addNewTile = (b: number[]) => { const empty = b.map((val, idx) => val === 0 ? idx : -1).filter(idx => idx !== -1); if (empty.length === 0) return; const idx = empty[Math.floor(Math.random() * empty.length)]; b[idx] = Math.random() < 0.9 ? 2 : 4; }; const move = (direction: 'up' | 'down' | 'left' | 'right') => { if (gameOver) return; let newBoard = [...board]; let moved = false; let addedScore = 0; const rotate = (b: number[]) => { const res = Array(16).fill(0); for(let r=0; r<4; r++) for(let c=0; c<4; c++) res[c*4 + (3-r)] = b[r*4+c]; return res; }; let rotations = 0; if (direction === 'up') rotations = 3; if (direction === 'right') rotations = 2; if (direction === 'down') rotations = 1; for(let i=0; i<rotations; i++) newBoard = rotate(newBoard); for(let r=0; r<4; r++) { let row = newBoard.slice(r*4, r*4+4).filter(v => v !== 0); for(let i=0; i<row.length-1; i++) { if(row[i] === row[i+1]) { row[i] *= 2; addedScore += row[i]; row.splice(i+1, 1); } } while(row.length < 4) row.push(0); for(let c=0; c<4; c++) { if (newBoard[r*4+c] !== row[c]) moved = true; newBoard[r*4+c] = row[c]; } } for(let i=0; i<(4-rotations)%4; i++) newBoard = rotate(newBoard); if (moved) { addNewTile(newBoard); setBoard(newBoard); const newScore = score + addedScore; setScore(newScore); if (!canMove(newBoard)) { setGameOver(true); saveHighScore(currentUser, '2048', newScore); } } }; const canMove = (b: number[]) => { if (b.includes(0)) return true; for(let i=0; i<16; i++) { if (i%4 < 3 && b[i] === b[i+1]) return true; if (i < 12 && b[i] === b[i+4]) return true; } return false; }; useEffect(() => { initGame(); }, []); const touchStart = useRef({x:0, y:0}); const handleTouchStart = (e: React.TouchEvent) => { touchStart.current = {x: e.touches[0].clientX, y: e.touches[0].clientY}; }; const handleTouchEnd = (e: React.TouchEvent) => { const dx = e.changedTouches[0].clientX - touchStart.current.x; const dy = e.changedTouches[0].clientY - touchStart.current.y; if (Math.abs(dx) > Math.abs(dy)) { if (Math.abs(dx) > 30) move(dx > 0 ? 'right' : 'left'); } else { if (Math.abs(dy) > 30) move(dy > 0 ? 'down' : 'up'); } }; return ( <div className="flex flex-col h-full bg-[#111] font-['Montserrat'] overflow-hidden animate-in slide-in-from-right"> {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Swipe to merge tiles to reach 2048!" />} <div className="p-4 flex justify-between items-center bg-[#1a1a1a] border-b border-white/10 z-10 shadow-lg"> <button onClick={onBack}><ArrowLeft className="text-gray-400 hover:text-white" /></button> <div className="flex flex-col items-center"> <h3 className="text-white font-bold text-xl tracking-wider">2048</h3> <div className="flex gap-4 text-xs font-bold"> <span className="text-orange-400">SCORE: {score}</span> <span className="text-gray-500">BEST: {Math.max(score, bestScore)}</span> </div> </div> <div className="flex gap-2"> <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button> <button onClick={initGame}><RotateCcw className="text-gray-400 hover:text-white" /></button> </div> </div> <div className="flex-1 flex flex-col items-center justify-center relative p-6 bg-gradient-to-br from-orange-900/20 to-black" onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}> <div className="bg-[#222] p-3 rounded-2xl border-4 border-[#333] shadow-2xl w-full max-w-[320px] aspect-square relative"> <div className="grid grid-cols-4 grid-rows-4 gap-2 h-full"> {board.map((val, i) => ( <div key={i} className={`rounded-lg flex items-center justify-center text-2xl font-bold transition-all duration-200 ${val ? 'scale-100' : 'scale-95 opacity-50'} ${val === 0 ? 'bg-[#333]' : val === 2 ? 'bg-gray-200 text-[#333]' : val === 4 ? 'bg-orange-100 text-[#333]' : val === 8 ? 'bg-orange-300 text-white' : val === 16 ? 'bg-orange-500 text-white' : val === 32 ? 'bg-orange-600 text-white' : 'bg-yellow-500 text-white shadow-[0_0_10px_gold]'}`}> {val || ''} </div> ))} </div> {gameOver && ( <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center rounded-xl animate-in fade-in"> <h2 className="text-3xl font-black text-white mb-2">GAME OVER</h2> <p className="text-orange-400 font-mono mb-4">Score: {score}</p> <button onClick={initGame} className="px-6 py-2 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform">Try Again</button> </div> )} </div> <p className="mt-8 text-gray-500 text-xs font-bold tracking-widest uppercase">Swipe to Move</p> </div> </div> ); };
const MemoryGame = ({ onBack, currentUser }: any) => { const ICONS = ['👻', '👽', '🤖', '👾', '🎃', '💀', '🤡', '👹']; const [cards, setCards] = useState<{id: number, icon: string, flipped: boolean, matched: boolean}[]>([]); const [flipped, setFlipped] = useState<number[]>([]); const [matches, setMatches] = useState(0); const [turns, setTurns] = useState(0); const [showHelp, setShowHelp] = useState(false); useEffect(() => { const deck = [...ICONS, ...ICONS].sort(() => Math.random() - 0.5).map((icon, id) => ({ id, icon, flipped: false, matched: false })); setCards(deck); }, []); const handleFlip = (idx: number) => { if (flipped.length === 2 || cards[idx].flipped || cards[idx].matched) return; const newCards = [...cards]; newCards[idx].flipped = true; setCards(newCards); const newFlipped = [...flipped, idx]; setFlipped(newFlipped); if (newFlipped.length === 2) { setTurns(t => t + 1); if (newCards[newFlipped[0]].icon === newCards[newFlipped[1]].icon) { newCards[newFlipped[0]].matched = true; newCards[newFlipped[1]].matched = true; setCards(newCards); setFlipped([]); setMatches(m => m + 1); } else { setTimeout(() => { newCards[newFlipped[0]].flipped = false; newCards[newFlipped[1]].flipped = false; setCards([...newCards]); setFlipped([]); }, 1000); } } }; return ( <div className="flex flex-col h-full bg-[#050505] animate-in slide-in-from-right"> {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Match pairs of cards!" />} <div className="p-4 bg-[#111] border-b border-white/10 flex justify-between items-center"> <button onClick={onBack}><ArrowLeft className="text-white"/></button> <h3 className="font-bold text-purple-400">MEMORY LEAK</h3> <div className="flex gap-4 items-center"> <button onClick={() => setShowHelp(true)} className="text-gray-400 hover:text-white"><HelpCircle size={20}/></button> <div className="text-xs font-bold text-gray-500">TURNS: {turns}</div> <div className="bg-purple-900/50 px-3 py-1 rounded-full text-xs font-bold text-white">{matches}/{ICONS.length}</div> </div> </div> <div className="flex-1 p-4 flex items-center justify-center"> <div className="grid grid-cols-4 gap-3 w-full max-w-sm"> {cards.map((c, i) => ( <div key={i} onClick={() => handleFlip(i)} className={`aspect-square rounded-xl flex items-center justify-center text-3xl cursor-pointer transition-all duration-300 transform ${c.flipped || c.matched ? 'rotate-y-180 bg-purple-600' : 'bg-[#222] hover:bg-[#333]'}`}> {(c.flipped || c.matched) ? c.icon : <Brain size={20} className="text-gray-700"/>} </div> ))} </div> </div> </div> ); };
const MathSprint = ({ onBack, currentUser, bestScore }: any) => { const [problem, setProblem] = useState({q: '', a: 0}); const [input, setInput] = useState(''); const [score, setScore] = useState(0); const [timeLeft, setTimeLeft] = useState(30); const [active, setActive] = useState(false); const [finished, setFinished] = useState(false); const [showHelp, setShowHelp] = useState(false); const generateProblem = () => { const op = Math.random() > 0.5 ? '+' : '-'; const a = Math.floor(Math.random() * 20) + 1; const b = Math.floor(Math.random() * 20) + 1; setProblem({ q: `${a} ${op} ${b}`, a: op === '+' ? a+b : a-b }); }; const startGame = () => { setScore(0); setTimeLeft(30); setActive(true); setFinished(false); generateProblem(); setInput(''); }; useEffect(() => { if (!active) return; const timer = setInterval(() => { setTimeLeft(t => { if (t <= 1) { setActive(false); setFinished(true); clearInterval(timer); return 0; } return t - 1; }); }, 1000); return () => clearInterval(timer); }, [active]); useEffect(() => { if (finished && score > bestScore) { saveHighScore(currentUser, 'math', score); } }, [finished, score, bestScore, currentUser]); const handleSubmit = (e: React.FormEvent) => { e.preventDefault(); if (parseInt(input) === problem.a) { setScore(s => s + 10); generateProblem(); setInput(''); } else { setScore(s => Math.max(0, s - 5)); setInput(''); } }; return ( <div className="flex flex-col h-full bg-black font-mono text-green-500 relative overflow-hidden animate-in slide-in-from-right"> {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Solve math problems in 30s." />} <div className="p-4 flex justify-between items-center z-10 border-b border-green-900/50"> <button onClick={onBack}><ArrowLeft/></button> <div className="text-center"><h3 className="font-bold tracking-widest">MATH_SPRINT_EXE</h3><div className="text-xs text-green-700">HIGH SCORE: {Math.max(score, bestScore)}</div></div> <div className="flex items-center gap-2"> <button onClick={() => setShowHelp(true)} className="text-green-700 hover:text-green-500"><HelpCircle size={20}/></button> <div className="text-xl font-bold">{score}</div> </div> </div> <div className="flex-1 flex flex-col items-center justify-center p-8 z-10"> {!active ? ( <div className="text-center"> <h1 className="text-6xl font-black mb-4">READY?</h1> {finished && <p className="text-white mb-6">FINAL SCORE: {score}</p>} <button onClick={startGame} className="bg-green-600 text-black px-8 py-3 rounded font-bold hover:bg-green-500">START SYSTEM</button> </div> ) : ( <div className="w-full max-w-xs text-center"> <div className="text-6xl font-bold mb-8 text-white">{problem.q}</div> <form onSubmit={handleSubmit}> <input type="number" value={input} onChange={e => setInput(e.target.value)} className="w-full bg-black border-b-2 border-green-500 text-center text-4xl p-2 outline-none text-green-400 focus:border-white transition-colors" autoFocus placeholder="?"/> </form> <div className="mt-8 text-sm">TIME REMAINING: {timeLeft}s</div> </div> )} </div> </div> ); };
const FlappyBird = ({ onBack, currentUser, bestScore }: any) => { const canvasRef = useRef<HTMLCanvasElement>(null); const [score, setScore] = useState(0); const [gameOver, setGameOver] = useState(false); const [showHelp, setShowHelp] = useState(false); const bird = useRef({ y: 200, velocity: 0 }); const pipes = useRef<{x: number, topHeight: number}[]>([]); const frameRef = useRef(0); const GAP = 150; const SPEED = 3; const GRAVITY = 0.5; const LIFT = -8; const init = () => { bird.current = { y: 200, velocity: 0 }; pipes.current = []; setScore(0); setGameOver(false); if(frameRef.current) cancelAnimationFrame(frameRef.current); frameRef.current = requestAnimationFrame(loop); }; const loop = () => { const cvs = canvasRef.current; if (!cvs) return; const ctx = cvs.getContext('2d'); if (!ctx) return; bird.current.velocity += GRAVITY; bird.current.y += bird.current.velocity; if (pipes.current.length === 0 || pipes.current[pipes.current.length - 1].x < cvs.width - 220) { pipes.current.push({ x: cvs.width, topHeight: Math.random() * (cvs.height - GAP - 100) + 50 }); } let crashed = false; pipes.current.forEach(p => { p.x -= SPEED; const birdLeft = 50, birdRight = 80, birdTop = bird.current.y, birdBottom = bird.current.y + 30; const pipeLeft = p.x, pipeRight = p.x + 50; if (birdRight > pipeLeft && birdLeft < pipeRight) { if (birdTop < p.topHeight || birdBottom > p.topHeight + GAP) crashed = true; } if (p.x + 50 < 50 && p.x + 50 + SPEED >= 50) setScore(s => s + 1); }); if (pipes.current[0] && pipes.current[0].x < -60) pipes.current.shift(); if (bird.current.y > cvs.height - 30 || bird.current.y < 0) crashed = true; ctx.fillStyle = '#0a0a0a'; ctx.fillRect(0, 0, cvs.width, cvs.height); ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1; for(let i=0; i<cvs.width; i+=40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,cvs.height); ctx.stroke(); } for(let i=0; i<cvs.height; i+=40) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(cvs.width,i); ctx.stroke(); } pipes.current.forEach(p => { const grad = ctx.createLinearGradient(p.x, 0, p.x + 50, 0); grad.addColorStop(0, '#064e3b'); grad.addColorStop(0.5, '#22c55e'); grad.addColorStop(1, '#064e3b'); ctx.fillStyle = grad; ctx.strokeStyle = '#4ade80'; ctx.lineWidth = 2; ctx.fillRect(p.x, 0, 50, p.topHeight); ctx.strokeRect(p.x, 0, 50, p.topHeight); ctx.fillRect(p.x, p.topHeight + GAP, 50, cvs.height - (p.topHeight + GAP)); ctx.strokeRect(p.x, p.topHeight + GAP, 50, cvs.height - (p.topHeight + GAP)); }); ctx.shadowBlur = 15; ctx.shadowColor = '#facc15'; ctx.fillStyle = '#facc15'; ctx.fillRect(50, bird.current.y, 30, 30); ctx.shadowBlur = 0; if (crashed) { setGameOver(true); setScore(s => { saveHighScore(currentUser, 'flappy', s); return s; }); return; } frameRef.current = requestAnimationFrame(loop); }; const jump = (e: any) => { e.preventDefault(); if (gameOver) return; bird.current.velocity = LIFT; }; useEffect(() => { init(); return () => cancelAnimationFrame(frameRef.current); }, []); return ( <div className="flex flex-col h-full bg-[#111] relative overflow-hidden animate-in slide-in-from-right font-['Montserrat']"> {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Tap to jump. Avoid pipes." />} <div className="p-4 flex justify-between items-center z-10 absolute top-0 left-0 right-0 bg-black/80 backdrop-blur-md border-b border-yellow-500/30"> <button onClick={onBack} className="bg-white/10 p-2 rounded-full border border-white/20"><ArrowLeft className="text-white"/></button> <div className="text-center"> <div className="text-yellow-400 font-bold text-xl tracking-widest drop-shadow-[0_0_5px_rgba(250,204,21,0.8)]">FLAPPY SQUARE</div> <div className="text-[10px] text-yellow-600 font-bold">BEST: {Math.max(score, bestScore)}</div> </div> <div className="flex items-center gap-2"> <button onClick={() => setShowHelp(true)} className="text-yellow-500 hover:text-yellow-300"><HelpCircle size={20}/></button> <div className="bg-yellow-500/20 px-4 py-1 rounded-full border border-yellow-500 text-yellow-300 font-mono font-bold">{score}</div> </div> </div> <canvas ref={canvasRef} width={window.innerWidth > 480 ? 480 : window.innerWidth} height={window.innerHeight} onMouseDown={jump} onTouchStart={jump} className="block w-full h-full cursor-pointer"/> {gameOver && ( <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-50 animate-in zoom-in"> <h2 className="text-4xl font-black text-white mb-2 italic tracking-tighter">CRASHED!</h2> <p className="text-yellow-400 font-mono mb-8 text-xl">Score: {score}</p> <button onClick={init} className="px-8 py-3 bg-yellow-500 text-black font-bold rounded-full hover:bg-yellow-400 shadow-[0_0_20px_rgba(234,179,8,0.5)]">RETRY</button> </div> )} </div> ); };
const CosmoDodge = ({ onBack, currentUser, bestScore }: any) => { const canvasRef = useRef<HTMLCanvasElement>(null); const [score, setScore] = useState(0); const [gameOver, setGameOver] = useState(false); const [showHelp, setShowHelp] = useState(false); const playerPos = useRef({ x: 0, y: 0 }); const targetPos = useRef({ x: 0, y: 0 }); const stars = useRef<{x: number, y: number, s: number, a: number}[]>([]); const meteors = useRef<{x: number, y: number, r: number, vx: number, vy: number}[]>([]); const animRef = useRef(0); const difficulty = useRef(1); const scoreRef = useRef(0); const init = () => { const cvs = canvasRef.current; if (!cvs) return; playerPos.current = { x: cvs.width / 2, y: cvs.height - 100 }; targetPos.current = { x: cvs.width / 2, y: cvs.height - 100 }; stars.current = Array(50).fill(0).map(() => ({ x: Math.random() * cvs.width, y: Math.random() * cvs.height, s: Math.random() * 2 + 1, a: Math.random() })); meteors.current = []; scoreRef.current = 0; setScore(0); setGameOver(false); difficulty.current = 1; if(animRef.current) cancelAnimationFrame(animRef.current); animRef.current = requestAnimationFrame(loop); }; const loop = () => { const cvs = canvasRef.current; if (!cvs) return; const ctx = cvs.getContext('2d'); if (!ctx) return; ctx.fillStyle = '#050505'; ctx.fillRect(0, 0, cvs.width, cvs.height); const smoothing = 0.15; playerPos.current.x += (targetPos.current.x - playerPos.current.x) * smoothing; playerPos.current.y += (targetPos.current.y - playerPos.current.y) * smoothing; ctx.fillStyle = '#ffffff'; stars.current.forEach(s => { s.y += s.s * difficulty.current; if (s.y > cvs.height) { s.y = 0; s.x = Math.random() * cvs.width; } ctx.globalAlpha = s.a; ctx.beginPath(); ctx.arc(s.x, s.y, s.s > 2 ? 1.5 : 1, 0, Math.PI*2); ctx.fill(); }); ctx.globalAlpha = 1; const px = playerPos.current.x; const py = playerPos.current.y; ctx.shadowBlur = 15; ctx.shadowColor = '#3b82f6'; ctx.fillStyle = '#3b82f6'; ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py - 20); ctx.lineTo(px - 15, py + 15); ctx.lineTo(px, py + 5); ctx.lineTo(px + 15, py + 15); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(px - 5, py + 15); ctx.lineTo(px, py + 25 + Math.random()*10); ctx.lineTo(px + 5, py + 15); ctx.fillStyle = '#f59e0b'; ctx.fill(); difficulty.current += 0.0005; if (Math.random() < 0.03 * difficulty.current) { const r = 10 + Math.random() * 20; meteors.current.push({ x: Math.random() * cvs.width, y: -50, r: r, vx: (Math.random() - 0.5) * difficulty.current, vy: (Math.random() * 3 + 2) * difficulty.current }); } ctx.shadowColor = '#ef4444'; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; let crashed = false; meteors.current.forEach((m, i) => { m.x += m.vx; m.y += m.vy; ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, Math.PI*2); ctx.stroke(); if (m.y > cvs.height + 50) meteors.current.splice(i, 1); const dx = m.x - px, dy = m.y - py, dist = Math.sqrt(dx*dx + dy*dy); if (dist < m.r + 10) crashed = true; }); if (crashed) { setGameOver(true); saveHighScore(currentUser, 'cosmo', Math.floor(scoreRef.current / 10)); return; } scoreRef.current++; setScore(Math.floor(scoreRef.current / 10)); animRef.current = requestAnimationFrame(loop); }; const handleInput = (e: React.MouseEvent | React.TouchEvent) => { if (gameOver) return; const cvs = canvasRef.current; if (!cvs) return; const rect = cvs.getBoundingClientRect(); const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX; const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY; let nextX = clientX - rect.left; let nextY = clientY - rect.top - 30; nextX = Math.max(15, Math.min(cvs.width - 15, nextX)); nextY = Math.max(15, Math.min(cvs.height - 15, nextY)); targetPos.current.x = nextX; targetPos.current.y = nextY; }; useEffect(() => { init(); return () => cancelAnimationFrame(animRef.current); }, []); return ( <div className="flex flex-col h-full bg-[#050505] touch-none cursor-none font-mono relative overflow-hidden animate-in slide-in-from-right"> {showHelp && <HelpModal onClose={() => setShowHelp(false)} rules="Drag to move. Dodge meteors." />} <div className="p-4 flex justify-between items-center z-10 absolute top-0 left-0 right-0 pointer-events-none"> <button onClick={onBack} className="bg-white/10 p-2 rounded-full pointer-events-auto border border-white/20"><ArrowLeft className="text-white"/></button> <div className="text-center"> <div className="text-blue-400 font-bold text-xl tracking-widest bg-black/50 px-3 rounded-full">SCORE: {score}</div> <div className="text-[10px] text-blue-600 font-bold">BEST: {Math.max(score, bestScore)}</div> </div> <button onClick={() => setShowHelp(true)} className="pointer-events-auto bg-white/10 p-2 rounded-full border border-white/20 text-white"><HelpCircle size={20}/></button> </div> <canvas ref={canvasRef} width={window.innerWidth > 480 ? 480 : window.innerWidth} height={window.innerHeight} className="block w-full h-full" onMouseMove={handleInput} onTouchMove={handleInput}/> {gameOver && ( <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-50 pointer-events-auto animate-in zoom-in"> <h2 className="text-4xl font-black text-white mb-2 italic tracking-tighter">MISSION FAILED</h2> <p className="text-blue-400 font-mono mb-8">Score: {score}</p> <button onClick={init} className="px-8 py-3 bg-blue-600 text-white font-bold rounded-full hover:bg-blue-500 shadow-[0_0_20px_rgba(37,99,235,0.5)]">RELAUNCH</button> </div> )} </div> ); };
const RadarLoader = ({ status, timeLeft }: any) => { return ( <div className="relative w-64 h-64 flex items-center justify-center"> <div className="absolute inset-0 rounded-full border border-green-900/40 bg-[radial-gradient(circle,_rgba(16,185,129,0.1)_0%,_transparent_70%)]"></div> <div className="absolute inset-4 rounded-full border border-green-500/10 animate-ping opacity-20"></div> <div className="absolute inset-16 rounded-full border border-green-500/20"></div> {status === 'searching' && ( <div className="absolute inset-0 rounded-full overflow-hidden"> <div className="w-full h-full animate-[spin_3s_linear_infinite]" style={{background: 'conic-gradient(from 0deg, transparent 0deg, rgba(34, 197, 94, 0.4) 340deg, transparent 360deg)'}}></div> </div> )} <div className="relative z-10 flex flex-col items-center bg-black/50 backdrop-blur-sm p-4 rounded-full border border-green-500/30 shadow-[0_0_30px_rgba(34,197,94,0.2)]"> {status === 'searching' && <span className="text-5xl font-black text-green-400 font-mono tracking-tighter drop-shadow-[0_0_10px_rgba(74,222,128,0.8)]">{timeLeft}</span>} {status === 'found' && <Zap size={48} className="text-yellow-400 fill-yellow-400 animate-bounce"/>} {status === 'failed' && <AlertCircle size={48} className="text-red-500 animate-pulse"/>} </div> </div> ); };
const MatchmakingLobby = ({ gameId, currentUser, onBack, onMatchFound }: any) => { const [status, setStatus] = useState<'searching' | 'locking' | 'found' | 'failed'>('searching'); const [timeLeft, setTimeLeft] = useState(60); const queueRef = useRef(db.ref(`multiplayer_games/queue/${gameId}`)); const myEntryRef = useRef<firebase.database.Reference | null>(null); const timerRef = useRef<any>(null); const getGameName = (id: string) => { const map: any = { 'magma': 'Magma Conquest', 'chess': 'Chess', 'rps': 'Rock Paper Scissors', 'battleship': 'Battleship', 'connect4': 'Connect 4', 'neontype': 'Speed Typer', 'checkers': 'Checkers' }; return map[id] || id.toUpperCase(); }; const createGameSession = async (matchId: string, p1Uid: string, p1Name: string, p2Uid: string, p2Name: string) => { const initialGameData: GameSession = { type: gameId as any, active: true, status: 'playing', turn: p1Uid, isMultiplayer: true, players: { p1: p1Uid, p1Name: p1Name, p2: p2Uid, p2Name: p2Name }, data: {} }; if (gameId === 'chess') { initialGameData.data.fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'; initialGameData.whiteTime = 900000; initialGameData.blackTime = 900000; } else if (gameId === 'connect4') { initialGameData.data.grid = {}; } else if (gameId === 'battleship') { initialGameData.data = { p1: {board:[], shots:[]}, p2: {board:[], shots:[]} }; } else if (gameId === 'magma' || gameId === 'checkers') { initialGameData.data.grid = null; } else if (gameId === 'neontype') { initialGameData.data = { text: "Speed is the essence of war. Technology creates new horizons.", matchId: matchId, p1: { progress: 0, wpm: 0 }, p2: { progress: 0, wpm: 0 }, startTime: Date.now() }; } else if (gameId === 'codebreaker') { initialGameData.data = { matchId: matchId }; initialGameData.data.startTime = Date.now(); } await db.ref(`chats/global_${matchId}/game`).set(initialGameData); }; useEffect(() => { myEntryRef.current = queueRef.current.push(); const myKey = myEntryRef.current.key; const joinQueue = async () => { await myEntryRef.current!.set({ uid: currentUser.uid, name: currentUser.name, avatar: currentUser.avatarURL, timestamp: firebase.database.ServerValue.TIMESTAMP, state: 'waiting' }); myEntryRef.current!.onDisconnect().remove(); }; joinQueue(); const handleQueue = (snapshot: firebase.database.DataSnapshot) => { if (status === 'found' || status === 'locking') return; const queue = snapshot.val(); if (!queue) return; const myKey = myEntryRef.current?.key; if (!myKey) return; if (queue[myKey]?.state === 'matched' && queue[myKey]?.matchId) { setStatus('found'); setTimeout(() => onMatchFound(queue[myKey].matchId), 1000); return; } const opponents = Object.entries(queue).filter(([k, v]: [string, any]) => k !== myKey && v.state === 'waiting'); if (opponents.length > 0) { const [oppKey, oppData] = opponents[0]; const opponentData = oppData as any; setStatus('locking'); const matchId = `match_${Date.now()}_${Math.floor(Math.random()*1000)}`; db.ref(`multiplayer_games/queue/${gameId}`).transaction((currentQueue) => { if (currentQueue && currentQueue[oppKey] && currentQueue[oppKey].state === 'waiting' && currentQueue[myKey] && currentQueue[myKey].state === 'waiting') { currentQueue[oppKey].state = 'matched'; currentQueue[oppKey].matchId = matchId; currentQueue[myKey].state = 'matched'; currentQueue[myKey].matchId = matchId; return currentQueue; } return; }, (error, committed) => { if (committed) { setStatus('found'); createGameSession(matchId, currentUser.uid, currentUser.name, opponentData.uid, opponentData.name); } else { setStatus('searching'); } }); } }; const onValueChange = queueRef.current.on('value', handleQueue); timerRef.current = setInterval(() => { setTimeLeft(t => { if (t <= 1) { setStatus('failed'); clearInterval(timerRef.current); queueRef.current.off('value', onValueChange); myEntryRef.current?.remove(); return 0; } return t - 1; }); }, 1000); return () => { queueRef.current.off('value', onValueChange); if (timerRef.current) clearInterval(timerRef.current); myEntryRef.current?.remove(); }; }, []); return ( <div className="flex flex-col h-full bg-[#050505] items-center justify-center p-8 relative overflow-hidden animate-in zoom-in"> <button onClick={onBack} className="absolute top-4 left-4 text-gray-500 hover:text-white z-20"><ArrowLeft/></button> <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-green-900/20 via-black to-black"></div> <div className="relative z-10 flex flex-col items-center text-center gap-8"> <h2 className="text-2xl font-bold text-white tracking-widest uppercase mb-4">Searching for Player</h2> <p className="text-gray-400 font-mono text-xs uppercase tracking-[0.2em] mb-8">{getGameName(gameId)}</p> <RadarLoader status={status} timeLeft={timeLeft} /> <div className="mt-8 h-8"> {status === 'searching' && <p className="text-green-500/50 text-xs animate-pulse">Scanning global frequencies...</p>} {status === 'locking' && <p className="text-yellow-500 text-xs font-bold">Opponent Found! Establishing connection...</p>} {status === 'found' && <p className="text-white text-sm font-bold">Match Confirmed! Launching...</p>} {status === 'failed' && ( <div className="flex flex-col gap-2"> <p className="text-red-500 text-xs font-bold">No opponent found.</p> <button onClick={onBack} className="text-white underline text-xs">Return to base</button> </div> )} </div> </div> </div> ); };

// --- MAIN GAME CENTER COMPONENT ---
export const GameCenter: React.FC<GameCenterProps> = ({ currentUser, onBack, onStartGlobalGame }) => {
    const [view, setView] = useState<'menu' | 'snake' | '2048' | 'memory' | 'math' | 'flappy' | 'cosmo' | 'lobby'>('menu');
    const [activeTab, setActiveTab] = useState<'solo' | 'multi'>('multi');
    const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
    const [showLeaderboard, setShowLeaderboard] = useState<string | null>(null);
    const [scores, setScores] = useState<Record<string, number>>({});
    const [onlineCount, setOnlineCount] = useState(0);

    useEffect(() => {
        db.ref(`users/${currentUser.uid}/scores`).on('value', snap => {
            if (snap.exists()) setScores(snap.val());
        });
        
        // Count real online users
        const onlineRef = db.ref('users').orderByChild('online').equalTo(true);
        const handleOnline = (snap: any) => setOnlineCount(snap.numChildren());
        onlineRef.on('value', handleOnline);
        return () => onlineRef.off('value', handleOnline);
    }, [currentUser.uid]);

    const startMatchmaking = (gameId: string) => {
        setSelectedGameId(gameId);
        setView('lobby');
    };

    if (showLeaderboard) {
        // Find game name
        const allGames = [...SOLO_GAMES, ...MULTI_GAMES];
        const gName = allGames.find(g => g.id === showLeaderboard)?.name || "Leaderboard";
        return <LeaderboardModal gameId={showLeaderboard} gameName={gName} currentUser={currentUser} onClose={() => setShowLeaderboard(null)} />;
    }

    if (view === 'snake') return <NeonSnake onBack={() => setView('menu')} currentUser={currentUser} bestScore={scores['snake'] || 0} />;
    if (view === '2048') return <Classic2048 onBack={() => setView('menu')} currentUser={currentUser} bestScore={scores['2048'] || 0} />;
    if (view === 'memory') return <MemoryGame onBack={() => setView('menu')} currentUser={currentUser} />;
    if (view === 'math') return <MathSprint onBack={() => setView('menu')} currentUser={currentUser} bestScore={scores['math'] || 0} />;
    if (view === 'flappy') return <FlappyBird onBack={() => setView('menu')} currentUser={currentUser} bestScore={scores['flappy'] || 0} />;
    if (view === 'cosmo') return <CosmoDodge onBack={() => setView('menu')} currentUser={currentUser} bestScore={scores['cosmo'] || 0} />;
    if (view === 'lobby' && selectedGameId) {
        return (
            <MatchmakingLobby 
                gameId={selectedGameId} 
                currentUser={currentUser} 
                onBack={() => setView('menu')} 
                onMatchFound={(matchId: string) => {
                    if (onStartGlobalGame) onStartGlobalGame(matchId);
                }} 
            />
        );
    }

    return (
        <div className="flex flex-col h-full bg-[#050505] font-['Montserrat'] overflow-y-auto text-white">
            <div className="p-6 pb-8">
                {/* Header */}
                <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-3">
                        <button onClick={onBack} className="bg-white/5 p-2 rounded-full hover:bg-white/10 text-gray-400 hover:text-white transition-colors border border-white/5"><ArrowLeft/></button>
                        <div>
                            <h1 className="text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-500 tracking-tighter uppercase">Arcade Center</h1>
                            <p className="text-[10px] text-gray-500 font-bold tracking-widest uppercase">Global Competitive Hub</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 bg-black/60 border border-green-500/30 px-3 py-1.5 rounded-full shadow-[0_0_15px_rgba(34,197,94,0.2)] animate-in fade-in">
                        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse shadow-[0_0_10px_#22c55e]"></div>
                        <span className="text-[10px] font-bold text-green-400 font-mono tracking-wide">{onlineCount} Online</span>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex p-1 bg-white/5 rounded-xl mb-8 border border-white/5 relative overflow-hidden">
                    <div className={`absolute top-1 bottom-1 w-[48%] bg-gradient-to-r ${activeTab === 'multi' ? 'from-cyan-600 to-blue-600 left-1' : 'from-green-600 to-emerald-600 left-[51%]'} rounded-lg transition-all duration-300 shadow-lg`}></div>
                    <button 
                        onClick={() => setActiveTab('multi')} 
                        className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 relative z-10 ${activeTab === 'multi' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        <Globe size={16}/> Multiplayer
                    </button>
                    <button 
                        onClick={() => setActiveTab('solo')} 
                        className={`flex-1 py-3 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 relative z-10 ${activeTab === 'solo' ? 'text-white' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        <Star size={16}/> Single Player
                    </button>
                </div>

                {/* CONTENT */}
                <div className="animate-in slide-in-from-bottom duration-500">
                    
                    {/* Featured Game Section */}
                    <div className="mb-8">
                        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                            <Zap size={14} className={activeTab === 'multi' ? 'text-cyan-400' : 'text-green-400'}/> Featured Game
                        </h2>
                        
                        {activeTab === 'multi' ? (
                            // Featured Multiplayer: Speed Typer
                            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-900/20 via-black to-black border border-cyan-500/30 p-4 h-40 shadow-[0_0_40px_rgba(6,182,212,0.15)] group flex flex-col justify-between">
                                <div className="flex items-start justify-between relative z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-cyan-500/10 rounded-lg border border-cyan-500/30"><Keyboard size={24} className="text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]"/></div>
                                        <div>
                                            <h3 className="text-lg font-black text-white italic tracking-tighter">SPEED TYPER</h3>
                                            <p className="text-gray-400 text-[9px] max-w-[150px]">Real-time high-stakes typing battles.</p>
                                        </div>
                                    </div>
                                    <div className="bg-cyan-900/30 px-2 py-1 rounded text-[8px] font-bold text-cyan-300 border border-cyan-500/20">POPULAR</div>
                                </div>
                                <div className="flex gap-2 relative z-10 mt-auto">
                                    <button onClick={() => startMatchmaking('neontype')} className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white font-bold py-2 rounded-lg shadow-lg shadow-cyan-900/50 flex items-center justify-center gap-2 transition-transform hover:scale-[1.02] active:scale-95 text-xs"><Play size={12} fill="currentColor"/> PLAY NOW</button>
                                    <button onClick={() => setShowLeaderboard('neontype')} className="bg-white/5 hover:bg-white/10 px-3 rounded-lg border border-white/10 text-gray-400 hover:text-white transition-colors"><Trophy size={14}/></button>
                                </div>
                                <div className="absolute -right-10 -top-10 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl group-hover:bg-cyan-500/20 transition-all duration-700"></div>
                            </div>
                        ) : (
                            // Featured Solo: Neon Snake
                            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-green-900/20 via-black to-black border border-green-500/30 p-4 h-40 shadow-[0_0_40px_rgba(34,197,94,0.15)] group flex flex-col justify-between">
                                <div className="flex items-start justify-between relative z-10">
                                    <div className="flex items-center gap-3">
                                        <div className="p-2 bg-green-500/10 rounded-lg border border-green-500/30"><Activity size={24} className="text-green-400 drop-shadow-[0_0_5px_rgba(74,222,128,0.8)]"/></div>
                                        <div>
                                            <h3 className="text-lg font-black text-white italic tracking-tighter">NEON SNAKE</h3>
                                            <p className="text-gray-400 text-[9px] max-w-[150px]">Classic gameplay reborn.</p>
                                        </div>
                                    </div>
                                    {scores['snake'] !== undefined && <div className="bg-black/50 backdrop-blur px-2 py-1 rounded text-[8px] font-mono text-green-300 border border-green-500/20">BEST: {scores['snake']}</div>}
                                </div>
                                <div className="flex gap-2 relative z-10 mt-auto">
                                    <button onClick={() => setView('snake')} className="flex-1 bg-green-600 hover:bg-green-500 text-white font-bold py-2 rounded-lg shadow-lg shadow-green-900/50 flex items-center justify-center gap-2 transition-transform hover:scale-[1.02] active:scale-95 text-xs"><Play size={12} fill="currentColor"/> PLAY NOW</button>
                                    <button onClick={() => setShowLeaderboard('snake')} className="bg-white/5 hover:bg-white/10 px-3 rounded-lg border border-white/10 text-gray-400 hover:text-white transition-colors"><Trophy size={14}/></button>
                                </div>
                                <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-green-500/10 rounded-full blur-3xl group-hover:bg-green-500/20 transition-all duration-700"></div>
                            </div>
                        )}
                    </div>

                    {/* Game Grid */}
                    <div>
                        <h2 className="text-xs font-bold text-gray-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                            <Grid size={14}/> All Games
                        </h2>
                        <div className="grid grid-cols-2 gap-3">
                            {(activeTab === 'multi' ? MULTI_GAMES.filter(g => g.id !== 'neontype') : SOLO_GAMES.filter(g => g.id !== 'snake')).map(g => (
                                <div key={g.id} className={`relative overflow-hidden rounded-xl border p-4 flex flex-col transition-all hover:scale-[1.02] active:scale-95 group ${g.style}`}>
                                    <div className="flex justify-between items-start mb-3">
                                        <div className={`p-2 rounded-lg bg-black/40 backdrop-blur-sm border border-white/10 shadow-lg`}>
                                            <g.icon className={`${g.iconColor}`} size={20}/>
                                        </div>
                                        {activeTab === 'solo' && (g as any).score !== undefined && <span className="text-[9px] font-mono text-white/70 bg-black/40 px-2 py-0.5 rounded border border-white/5">High: {(g as any).score}</span>}
                                    </div>
                                    <div className="font-bold text-sm text-white mb-1 tracking-tight">{g.name}</div>
                                    <div className="text-[9px] text-white/50 mb-4 font-medium uppercase tracking-wider">{activeTab === 'multi' ? 'PvP Arena' : 'Solo Arcade'}</div>
                                    
                                    <div className="mt-auto flex gap-2">
                                        <button 
                                            onClick={() => activeTab === 'multi' ? startMatchmaking(g.id) : setView(g.id as any)} 
                                            className="flex-1 bg-white/10 hover:bg-white/20 py-2 rounded-lg text-[10px] font-bold text-white transition-colors border border-white/5 backdrop-blur-sm"
                                        >
                                            PLAY
                                        </button>
                                        <button 
                                            onClick={() => setShowLeaderboard(g.id)} 
                                            className="px-2.5 bg-black/20 hover:bg-black/40 rounded-lg text-white/50 hover:text-yellow-400 transition-colors border border-white/5 backdrop-blur-sm"
                                        >
                                            <Trophy size={14}/>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Data Arrays with Specific Neon Themes
const SOLO_GAMES = [
    { id: 'snake', name: 'Neon Snake', icon: Activity, style: '', iconColor: '' }, // Featured
    { 
        id: '2048', name: '2048', icon: Square, score: 0, 
        style: 'bg-gradient-to-br from-orange-900/30 via-[#121212] to-black border-orange-500/40 shadow-[0_0_20px_rgba(249,115,22,0.15)]',
        iconColor: 'text-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]'
    },
    { 
        id: 'flappy', name: 'Flappy Square', icon: Feather, score: 0, 
        style: 'bg-gradient-to-br from-yellow-900/30 via-[#121212] to-black border-yellow-500/40 shadow-[0_0_20px_rgba(234,179,8,0.15)]',
        iconColor: 'text-yellow-500 drop-shadow-[0_0_8px_rgba(234,179,8,0.8)]'
    },
    { 
        id: 'cosmo', name: 'Cosmo Dodge', icon: Rocket, score: 0, 
        style: 'bg-gradient-to-br from-blue-900/30 via-[#121212] to-black border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.15)]',
        iconColor: 'text-blue-500 drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]'
    },
    { 
        id: 'math', name: 'Math Sprint', icon: Brain, score: 0, 
        style: 'bg-gradient-to-br from-emerald-900/30 via-[#121212] to-black border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.15)]',
        iconColor: 'text-emerald-500 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]'
    },
    { 
        id: 'memory', name: 'Memory Leak', icon: Zap, score: 0, 
        style: 'bg-gradient-to-br from-purple-900/30 via-[#121212] to-black border-purple-500/40 shadow-[0_0_20px_rgba(168,85,247,0.15)]',
        iconColor: 'text-purple-500 drop-shadow-[0_0_8px_rgba(168,85,247,0.8)]'
    },
];

const MULTI_GAMES = [
    { id: 'neontype', name: 'Speed Typer', icon: Keyboard, style: '', iconColor: '' }, // Featured
    { 
        id: 'chess', name: 'Chess', icon: Crown, 
        style: 'bg-gradient-to-br from-gray-800 via-[#121212] to-black border-gray-500/40 shadow-[0_0_20px_rgba(255,255,255,0.1)]',
        iconColor: 'text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]'
    },
    { 
        id: 'connect4', name: 'Connect 4', icon: CircleDot, 
        style: 'bg-gradient-to-br from-blue-900/30 via-[#121212] to-black border-blue-500/40 shadow-[0_0_20px_rgba(59,130,246,0.15)]',
        iconColor: 'text-blue-500 drop-shadow-[0_0_8px_rgba(59,130,246,0.8)]'
    },
    { 
        id: 'battleship', name: 'Battleship', icon: Crosshair, 
        style: 'bg-gradient-to-br from-red-900/30 via-[#121212] to-black border-red-500/40 shadow-[0_0_20px_rgba(239,68,68,0.15)]',
        iconColor: 'text-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.8)]'
    },
    { 
        id: 'magma', name: 'Magma', icon: Flame, 
        style: 'bg-gradient-to-br from-orange-900/30 via-[#121212] to-black border-orange-500/40 shadow-[0_0_20px_rgba(249,115,22,0.15)]',
        iconColor: 'text-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]'
    },
    { 
        id: 'checkers', name: 'Checkers', icon: Grid, 
        style: 'bg-gradient-to-br from-green-900/30 via-[#121212] to-black border-green-500/40 shadow-[0_0_20px_rgba(34,197,94,0.15)]',
        iconColor: 'text-green-500 drop-shadow-[0_0_8px_rgba(34,197,94,0.8)]'
    },
    { 
        id: 'codebreaker', name: 'Code Breaker', icon: Type, 
        style: 'bg-gradient-to-br from-emerald-900/30 via-[#121212] to-black border-emerald-500/40 shadow-[0_0_20px_rgba(16,185,129,0.15)]',
        iconColor: 'text-emerald-500 drop-shadow-[0_0_8px_rgba(16,185,129,0.8)]'
    },
];
