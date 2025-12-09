import React, { useRef, useState, useEffect } from 'react';
import { GameSession, User } from '../types';
import { X, Eraser, Download, Check, Trash2, Undo2, Palette, PenTool, GripVertical, Trophy, Flag } from 'lucide-react';

interface DrawingCanvasProps {
  game: GameSession;
  currentUser: User;
  onClose: () => void;
  updateGame: (updates: any) => void;
}

interface Point {
    x: number;
    y: number;
}

interface Stroke {
    points: Point[];
    color: string;
    size: number;
    opacity: number;
    isEraser: boolean;
}

const COLORS = [
    '#ffffff', '#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', '#000000'
];

export const DrawingCanvas: React.FC<DrawingCanvasProps> = ({ game, currentUser, onClose, updateGame }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  // Local drawing state
  const [isDrawing, setIsDrawing] = useState(false);
  const [currentPoints, setCurrentPoints] = useState<Point[]>([]);
  
  // Tool state
  const [color, setColor] = useState('#ffffff');
  const [brushSize, setBrushSize] = useState(4);
  const [opacity, setOpacity] = useState(1);
  const [isEraser, setIsEraser] = useState(false);
  const [showTools, setShowTools] = useState(true);

  // Sync state
  const strokes: Stroke[] = game.data?.strokes || [];
  const isWinner = !!game.winner;

  // Initialize & Resize
  useEffect(() => {
    const handleResize = () => {
        if (containerRef.current && canvasRef.current) {
            // Set canvas size to match container
            canvasRef.current.width = containerRef.current.clientWidth;
            canvasRef.current.height = containerRef.current.clientHeight;
            drawAllStrokes();
        }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize(); // Initial
    
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Sync Listener: Redraw when strokes change in DB
  useEffect(() => {
     drawAllStrokes();
  }, [game.data?.strokes]);

  const drawAllStrokes = () => {
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (!canvas || !ctx) return;

      // Clear
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Draw stored strokes
      strokes.forEach(s => {
          if (s.points.length < 2) return;
          
          ctx.beginPath();
          ctx.strokeStyle = s.isEraser ? '#151515' : s.color;
          ctx.lineWidth = s.size;
          ctx.globalAlpha = s.isEraser ? 1 : s.opacity;
          
          ctx.moveTo(s.points[0].x, s.points[0].y);
          for (let i = 1; i < s.points.length; i++) {
              ctx.lineTo(s.points[i].x, s.points[i].y);
          }
          ctx.stroke();
      });
      
      // Draw current stroke (live preview)
      if (currentPoints.length > 0) {
          ctx.beginPath();
          ctx.strokeStyle = isEraser ? '#151515' : color;
          ctx.lineWidth = brushSize;
          ctx.globalAlpha = isEraser ? 1 : opacity;
          
          ctx.moveTo(currentPoints[0].x, currentPoints[0].y);
          for (let i = 1; i < currentPoints.length; i++) {
              ctx.lineTo(currentPoints[i].x, currentPoints[i].y);
          }
          ctx.stroke();
      }
  };

  const getPoint = (e: React.MouseEvent | React.TouchEvent | MouseEvent | TouchEvent): Point | null => {
      if (!canvasRef.current) return null;
      const rect = canvasRef.current.getBoundingClientRect();
      const clientX = 'touches' in e ? e.touches[0].clientX : (e as React.MouseEvent).clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : (e as React.MouseEvent).clientY;
      return {
          x: clientX - rect.left,
          y: clientY - rect.top
      };
  };

  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
      e.preventDefault(); 
      if (isWinner) return;
      const p = getPoint(e);
      if (p) {
          setIsDrawing(true);
          setCurrentPoints([p]);
      }
  };

  const draw = (e: React.MouseEvent | React.TouchEvent) => {
      if (!isDrawing) return;
      e.preventDefault();
      const p = getPoint(e);
      if (p) {
          const newPoints = [...currentPoints, p];
          setCurrentPoints(newPoints);
          
          // Live render just the new segment
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext('2d');
          if (canvas && ctx && newPoints.length >= 2) {
              const last = newPoints[newPoints.length - 2];
              const curr = newPoints[newPoints.length - 1];
              
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              ctx.beginPath();
              ctx.strokeStyle = isEraser ? '#151515' : color;
              ctx.lineWidth = brushSize;
              ctx.globalAlpha = isEraser ? 1 : opacity;
              ctx.moveTo(last.x, last.y);
              ctx.lineTo(curr.x, curr.y);
              ctx.stroke();
          }
      }
  };

  const stopDrawing = () => {
      if (!isDrawing) return;
      setIsDrawing(false);
      
      // Save stroke to DB
      if (currentPoints.length > 1) {
          const newStroke: Stroke = {
              points: currentPoints,
              color,
              size: brushSize,
              opacity,
              isEraser
          };
          const newStrokes = [...strokes, newStroke];
          updateGame({ 'data/strokes': newStrokes });
      }
      setCurrentPoints([]);
  };

  const handleUndo = () => {
      if (strokes.length === 0 || isWinner) return;
      const newStrokes = strokes.slice(0, -1);
      updateGame({ 'data/strokes': newStrokes });
  };

  const handleClear = () => {
      if (isWinner) return;
      if (confirm("Clear the entire canvas?")) {
          updateGame({ 'data/strokes': [] });
      }
  };

  const handleSave = () => {
      if (!canvasRef.current) return;
      const link = document.createElement('a');
      link.download = `drawing_${Date.now()}.png`;
      link.href = canvasRef.current.toDataURL();
      link.click();
  };
  
  // onClose acts as resign or close based on game state in parent,
  // but we can provide visual cues here.

  return (
    <div className="fixed inset-0 z-50 bg-[#151515] flex flex-col font-['Montserrat'] animate-in slide-in-from-bottom">
        {/* Top Bar */}
        <div className="bg-[#0f0c29] p-4 flex justify-between items-center border-b border-white/5 shadow-lg z-20">
            <div className="flex items-center gap-2">
                <Palette className="text-purple-400" size={24}/>
                <div>
                    <h2 className="text-white font-bold leading-none">Collab Canvas</h2>
                    <p className="text-[10px] text-gray-400">Live with {game.players.p1 === currentUser.uid ? game.players.p2Name : game.players.p1Name}</p>
                </div>
            </div>
            <div className="flex gap-2">
                <button onClick={handleSave} className="bg-white/5 p-2 rounded-full hover:bg-white/10 text-gray-300" title="Save Image"><Download size={20}/></button>
                <button onClick={onClose} className="bg-red-600/20 text-red-400 px-4 py-2 rounded-full text-xs font-bold border border-red-600/30 hover:bg-red-600/30 flex items-center gap-2">
                     {isWinner ? 'Close' : <><Flag size={14}/> End Session</>}
                </button>
            </div>
        </div>
        
        {/* Winner Overlay */}
        {isWinner && (
            <div className="absolute inset-0 z-40 bg-black/80 flex flex-col items-center justify-center text-white animate-in zoom-in">
                 <Trophy size={64} className="text-yellow-500 mb-4"/>
                 <h2 className="text-3xl font-bold mb-2 text-center">{game.winnerName} Ended the Session</h2>
                 <p className="text-gray-400 text-sm mb-8">Drawing Completed</p>
                 <button onClick={onClose} className="px-8 py-3 bg-[#d500f9] rounded-full font-bold shadow-lg hover:bg-[#a900c6]">Close</button>
            </div>
        )}

        {/* Main Canvas Area */}
        <div className="flex-1 relative overflow-hidden" ref={containerRef}>
            <canvas
                ref={canvasRef}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="cursor-crosshair bg-[#151515] touch-none"
            />
            
            {/* Floating Toolbar */}
            {!isWinner && (
            <div className={`absolute left-4 top-4 bottom-4 transition-transform duration-300 flex flex-col items-start ${showTools ? 'translate-x-0' : '-translate-x-[110%]'}`}>
                <div className="bg-[#1a1a1a]/90 backdrop-blur-md border border-white/10 p-3 rounded-2xl shadow-2xl flex flex-col gap-4 max-h-full overflow-y-auto w-16 no-scrollbar">
                    
                    {/* Color Picker */}
                    <div className="flex flex-col gap-2 items-center">
                        {COLORS.map(c => (
                            <button 
                                key={c} 
                                onClick={() => { setColor(c); setIsEraser(false); }}
                                className={`w-8 h-8 rounded-full border-2 transition-transform ${color === c && !isEraser ? 'scale-110 border-white' : 'border-transparent hover:scale-105'}`}
                                style={{ backgroundColor: c }}
                            />
                        ))}
                    </div>

                    <div className="h-[1px] bg-white/10 w-full my-1"></div>

                    {/* Tools */}
                    <button onClick={() => setIsEraser(false)} className={`p-2 rounded-xl ${!isEraser ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'}`} title="Brush"><PenTool size={20}/></button>
                    <button onClick={() => setIsEraser(true)} className={`p-2 rounded-xl ${isEraser ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-white'}`} title="Eraser"><Eraser size={20}/></button>
                    
                    {/* Sliders */}
                    <div className="relative group flex flex-col items-center gap-1">
                        <span className="text-[8px] text-gray-500 font-bold">SIZE</span>
                        <input 
                            type="range" min="1" max="40" 
                            value={brushSize} onChange={e => setBrushSize(Number(e.target.value))}
                            className="h-20 w-1 bg-gray-700 rounded-lg appearance-none cursor-pointer vertical-slider"
                            style={{ WebkitAppearance: 'slider-vertical' as any }}
                        />
                    </div>

                    <div className="relative group flex flex-col items-center gap-1">
                        <span className="text-[8px] text-gray-500 font-bold">OPAC</span>
                        <input 
                            type="range" min="0.1" max="1" step="0.1"
                            value={opacity} onChange={e => setOpacity(Number(e.target.value))}
                            className="h-20 w-1 bg-gray-700 rounded-lg appearance-none cursor-pointer vertical-slider"
                            style={{ WebkitAppearance: 'slider-vertical' as any }}
                        />
                    </div>

                    <div className="h-[1px] bg-white/10 w-full my-1"></div>

                    <button onClick={handleUndo} className="p-2 text-gray-400 hover:text-white" title="Undo"><Undo2 size={20}/></button>
                    <button onClick={handleClear} className="p-2 text-red-400 hover:text-red-300" title="Clear All"><Trash2 size={20}/></button>
                </div>
            </div>
            )}

            {/* Toggle Handle */}
            {!isWinner && (
            <button 
                onClick={() => setShowTools(!showTools)} 
                className={`absolute top-1/2 transition-all duration-300 bg-white/10 p-1 rounded-r-lg hover:bg-white/20 text-white ${showTools ? 'left-20' : 'left-0'}`}
            >
                <GripVertical size={16}/>
            </button>
            )}
        </div>
    </div>
  );
};