import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, Trophy, RotateCcw, Gamepad2 } from 'lucide-react';

const TRACKS = [
  { id: 1, title: 'AI Track 1 - Cyber Pulse', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'AI Track 2 - Neon Glide', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'AI Track 3 - Synth Wave', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }];
const INITIAL_DIRECTION = { x: 0, y: -1 };

export default function App() {
  // --- Music Player State ---
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback failed", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex]);

  const nextTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);

  // --- Snake Game State ---
  const [snake, setSnake] = useState<{x: number, y: number}[]>(INITIAL_SNAKE);
  const [direction, setDirection] = useState(INITIAL_DIRECTION);
  const directionRef = useRef(INITIAL_DIRECTION); // Used to prevent quick double-turn self-collisions
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isGameActive, setIsGameActive] = useState(false);

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
        newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
        };
        const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
        if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    directionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setGameOver(false);
    setIsGameActive(false); // require keypress to start
    setFood(generateFood(INITIAL_SNAKE));
  };

  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault(); // Prevent window scrolling
        
        if (gameOver) return;
        if (!isGameActive) setIsGameActive(true);

        const cd = directionRef.current; // current direction

        switch (e.key) {
          case 'ArrowUp':
            if (cd.y !== 1) setDirection({ x: 0, y: -1 });
            break;
          case 'ArrowDown':
            if (cd.y !== -1) setDirection({ x: 0, y: 1 });
            break;
          case 'ArrowLeft':
            if (cd.x !== 1) setDirection({ x: -1, y: 0 });
            break;
          case 'ArrowRight':
            if (cd.x !== -1) setDirection({ x: 1, y: 0 });
            break;
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isGameActive, gameOver]);

  useEffect(() => {
    if (!isGameActive || gameOver) return;

    const moveSnake = () => {
      setSnake(prevSnake => {
        directionRef.current = direction; // Lock in the executed direction
        const head = prevSnake[0];
        const newHead = { x: head.x + direction.x, y: head.y + direction.y };

        // Wall collision
        if (newHead.x < 0 || newHead.x >= GRID_SIZE || newHead.y < 0 || newHead.y >= GRID_SIZE) {
          setGameOver(true);
          return prevSnake;
        }

        // Self collision
        if (prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Eat food checks
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore(s => s + 10);
          setFood(generateFood(newSnake));
        } else {
          newSnake.pop();
        }

        return newSnake;
      });
    };

    const gameInterval = setInterval(moveSnake, 120); // Snake speed
    return () => clearInterval(gameInterval);
  }, [direction, food, gameOver, isGameActive, generateFood]);


  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans text-slate-200">
      <audio 
        ref={audioRef} 
        src={TRACKS[currentTrackIndex].url} 
        onEnded={nextTrack}
      />

      {/* Decorative background gradients */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-600/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-fuchsia-600/10 rounded-full blur-[100px] pointer-events-none" />
      
      <div className="z-10 w-full max-w-5xl flex flex-col lg:flex-row items-center lg:items-start justify-center gap-8 lg:gap-16">
        
        {/* Game Container */}
        <div className="flex flex-col items-center p-6 sm:p-8 bg-slate-900/60 border border-slate-800 rounded-3xl shadow-[0_0_40px_rgba(6,182,212,0.15)] backdrop-blur-xl">
          
          <div className="w-full flex justify-between items-end mb-6 border-b border-cyan-900/40 pb-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-emerald-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]">
                NEON SNAKE
              </h1>
              <p className="text-xs text-cyan-500/70 uppercase tracking-[0.2em] mt-1 font-medium flex items-center gap-2">
                <Gamepad2 className="w-4 h-4" /> Use arrow keys to play
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-slate-100 font-mono tracking-tighter drop-shadow-[0_0_5px_rgba(34,211,238,0.3)]">
                {score.toString().padStart(4, '0')}
              </div>
              <div className="text-[10px] text-fuchsia-400 uppercase tracking-widest font-semibold flex items-center justify-end gap-1">
                <Trophy className="w-3 h-3" /> High: {highScore}
              </div>
            </div>
          </div>

          {/* Game Grid */}
          <div className="relative bg-slate-950 border border-cyan-500/30 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(6,182,212,0.15)] ring-1 ring-white/5"
               style={{ width: '400px', height: '400px' }}>
            
            {/* Grid Pattern overlay */}
            <div className="absolute inset-0 opacity-[0.03]" 
                 style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,1) 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
            
            {/* Food Element */}
            <div className="absolute w-[20px] h-[20px] bg-fuchsia-500 rounded-full shadow-[0_0_15px_rgba(217,70,239,0.9)] animate-pulse"
                 style={{ left: `${food.x * 20}px`, top: `${food.y * 20}px` }} />

            {/* Snake Elements */}
            {snake.map((segment, i) => (
              <div 
                key={`${segment.x}-${segment.y}-${i}`}
                className={`absolute w-[20px] h-[20px] ${i === 0 ? 'bg-cyan-300 z-10 rounded-sm' : 'bg-cyan-500/70 border border-cyan-950/80 rounded-[2px]'}`}
                style={{ 
                   left: `${segment.x * 20}px`, 
                   top: `${segment.y * 20}px`,
                   boxShadow: i === 0 ? '0 0 20px rgba(103,232,249,0.8)' : 'none',
                   transition: 'all 0.1s linear'
                }}
              />
            ))}

            {/* Overlays */}
            {!isGameActive && !gameOver && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/40 backdrop-blur-[2px]">
                <p className="px-4 py-2 bg-slate-900 border border-cyan-500/40 text-cyan-400 font-medium rounded-full shadow-[0_0_20px_rgba(6,182,212,0.3)] animate-pulse">
                  Press any arrow key to start
                </p>
              </div>
            )}

            {gameOver && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-sm z-20">
                <span className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-fuchsia-400 to-red-500 drop-shadow-[0_0_10px_rgba(239,68,68,0.5)] mb-2">
                  GAME OVER
                </span>
                <span className="text-slate-300 font-mono text-lg mb-6">Final Score: {score}</span>
                <button 
                  onClick={resetGame}
                  className="flex items-center gap-2 px-6 py-3 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/50 hover:border-cyan-400 rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                >
                  <RotateCcw className="w-5 h-5" /> Play Again
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Music Player Container */}
        <div className="flex flex-col w-full max-w-[400px] lg:mt-24 p-6 bg-slate-900/60 border border-fuchsia-500/20 rounded-3xl shadow-[0_0_40px_rgba(217,70,239,0.1)] backdrop-blur-xl">
          
          <h2 className="text-lg font-medium text-slate-100 flex items-center gap-2 drop-shadow-[0_0_5px_rgba(255,255,255,0.2)]">
            <Volume2 className="w-5 h-5 text-fuchsia-400" />
            Vibe Station
          </h2>
          
          <p className="text-sm text-slate-400 mt-1 mb-8">
            Background beats for your high score
          </p>

          <div className="bg-slate-950/80 p-5 rounded-2xl border border-white/5 mb-8 relative overflow-hidden group shadow-inner">
            <div className="absolute inset-0 bg-gradient-to-br from-fuchsia-500/5 to-cyan-500/5 opacity-50 transition-opacity" />
            
            <div className="relative z-10">
              <div className="text-[10px] text-fuchsia-400/80 uppercase tracking-[0.2em] font-semibold mb-2 flex items-center gap-2">
                Now Playing 
                {isPlaying && (
                  <span className="flex gap-[2px] h-3 items-end">
                    <span className="w-1 bg-fuchsia-500 animate-[bounce_1s_infinite] h-full" />
                    <span className="w-1 bg-fuchsia-500 animate-[bounce_0.8s_infinite] h-2/3" />
                    <span className="w-1 bg-fuchsia-500 animate-[bounce_1.2s_infinite] h-4/5" />
                  </span>
                )}
              </div>
              <div className="text-base text-slate-100 font-medium truncate drop-shadow-md">
                {TRACKS[currentTrackIndex].title}
              </div>
            </div>
          </div>
          
          <div className="flex items-center justify-center gap-8 text-slate-300">
            <button 
              onClick={prevTrack} 
              className="p-2 hover:text-fuchsia-400 hover:scale-110 transition-all focus:outline-none"
            >
              <SkipBack className="w-7 h-7" />
            </button>
            <button 
              onClick={() => setIsPlaying(!isPlaying)} 
              className="w-16 h-16 bg-gradient-to-br from-fuchsia-500 to-pink-600 hover:from-fuchsia-400 hover:to-pink-500 shadow-[0_0_20px_rgba(217,70,239,0.4)] hover:shadow-[0_0_25px_rgba(217,70,239,0.7)] text-white rounded-full flex items-center justify-center transition-all focus:outline-none focus:ring-4 focus:ring-fuchsia-500/30"
            >
              {isPlaying ? (
                <Pause className="w-7 h-7 fill-current" />
              ) : (
                <Play className="w-7 h-7 fill-current ml-1" />
              )}
            </button>
            <button 
              onClick={nextTrack} 
              className="p-2 hover:text-fuchsia-400 hover:scale-110 transition-all focus:outline-none"
            >
              <SkipForward className="w-7 h-7" />
            </button>
          </div>
          
        </div>

      </div>
    </div>
  );
}
