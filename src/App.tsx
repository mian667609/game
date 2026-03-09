/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, RotateCcw, Pause, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Settings2 } from 'lucide-react';

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type GameStatus = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

const GRID_SIZE = 20;
const INITIAL_SNAKE: Point[] = [
  { x: 10, y: 10 },
  { x: 10, y: 11 },
  { x: 10, y: 12 },
];
const INITIAL_DIRECTION: Direction = 'UP';
const SPEEDS = {
  Easy: 200,
  Medium: 150,
  Hard: 100,
  Expert: 60,
};

export default function App() {
  const [snake, setSnake] = useState<Point[]>(INITIAL_SNAKE);
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [direction, setDirection] = useState<Direction>(INITIAL_DIRECTION);
  const [status, setStatus] = useState<GameStatus>('IDLE');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [difficulty, setDifficulty] = useState<keyof typeof SPEEDS>('Medium');
  
  const gameLoopRef = useRef<NodeJS.Timeout | null>(null);
  const lastDirectionRef = useRef<Direction>(INITIAL_DIRECTION);

  // Generate random food not on snake body
  const generateFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      const isOnSnake = currentSnake.some(segment => segment.x === newFood.x && segment.y === newFood.y);
      if (!isOnSnake) break;
    }
    return newFood;
  }, []);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDirection(INITIAL_DIRECTION);
    lastDirectionRef.current = INITIAL_DIRECTION;
    setScore(0);
    setFood(generateFood(INITIAL_SNAKE));
    setStatus('PLAYING');
  };

  const moveSnake = useCallback(() => {
    setSnake(prevSnake => {
      const head = prevSnake[0];
      const newHead = { ...head };

      switch (direction) {
        case 'UP': newHead.y -= 1; break;
        case 'DOWN': newHead.y += 1; break;
        case 'LEFT': newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
      }

      // Check collisions
      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE ||
        prevSnake.some(segment => segment.x === newHead.x && segment.y === newHead.y)
      ) {
        setStatus('GAME_OVER');
        return prevSnake;
      }

      const newSnake = [newHead, ...prevSnake];

      // Check if food eaten
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }

      lastDirectionRef.current = direction;
      return newSnake;
    });
  }, [direction, food, generateFood]);

  useEffect(() => {
    if (status === 'PLAYING') {
      gameLoopRef.current = setInterval(moveSnake, SPEEDS[difficulty]);
    } else {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    }
    return () => {
      if (gameLoopRef.current) clearInterval(gameLoopRef.current);
    };
  }, [status, moveSnake, difficulty]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp': if (lastDirectionRef.current !== 'DOWN') setDirection('UP'); break;
        case 'ArrowDown': if (lastDirectionRef.current !== 'UP') setDirection('DOWN'); break;
        case 'ArrowLeft': if (lastDirectionRef.current !== 'RIGHT') setDirection('LEFT'); break;
        case 'ArrowRight': if (lastDirectionRef.current !== 'LEFT') setDirection('RIGHT'); break;
        case ' ': 
          if (status === 'PLAYING') setStatus('PAUSED');
          else if (status === 'PAUSED') setStatus('PLAYING');
          else if (status === 'IDLE' || status === 'GAME_OVER') resetGame();
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status]);

  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
    }
  }, [score, highScore]);

  return (
    <div className="min-h-screen bg-neutral-900 text-white font-sans flex flex-col items-center justify-center p-4">
      {/* Header */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8 text-center"
      >
        <h1 className="text-5xl font-bold tracking-tighter mb-2 bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
          SNAKE ADVENTURE
        </h1>
        <div className="flex gap-6 justify-center text-sm font-mono text-neutral-400">
          <div className="flex items-center gap-2">
            <Trophy size={16} className="text-yellow-500" />
            <span>HIGH SCORE: {highScore}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>SCORE: {score}</span>
          </div>
        </div>
      </motion.div>

      {/* Game Board Container */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-1000"></div>
        
        <div className="relative bg-neutral-800 p-2 rounded-xl shadow-2xl border border-white/5 overflow-hidden">
          {/* Grid */}
          <div 
            className="grid bg-neutral-900 rounded-lg overflow-hidden"
            style={{ 
              gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
              width: 'min(85vw, 400px)',
              height: 'min(85vw, 400px)'
            }}
          >
            {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
              const x = i % GRID_SIZE;
              const y = Math.floor(i / GRID_SIZE);
              const isSnakeHead = snake[0].x === x && snake[0].y === y;
              const isSnakeBody = snake.slice(1).some(s => s.x === x && s.y === y);
              const isFood = food.x === x && food.y === y;

              return (
                <div 
                  key={i} 
                  className="relative flex items-center justify-center border-[0.5px] border-white/5"
                >
                  {isSnakeHead && (
                    <motion.div 
                      layoutId="snake-head"
                      className="w-full h-full bg-emerald-400 rounded-sm z-20 shadow-[0_0_10px_rgba(52,211,153,0.5)]"
                    />
                  )}
                  {isSnakeBody && (
                    <div className="w-[85%] h-[85%] bg-emerald-600/80 rounded-sm z-10" />
                  )}
                  {isFood && (
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: [0.8, 1.1, 1] }}
                      transition={{ repeat: Infinity, duration: 1.5 }}
                      className="w-[70%] h-[70%] bg-rose-500 rounded-full z-10 shadow-[0_0_12px_rgba(244,63,94,0.6)]"
                    />
                  )}
                </div>
              );
            })}
          </div>

          {/* Overlays */}
          <AnimatePresence>
            {status !== 'PLAYING' && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center"
              >
                {status === 'IDLE' && (
                  <>
                    <Play size={48} className="text-emerald-400 mb-4" />
                    <h2 className="text-2xl font-bold mb-4">Ready to Play?</h2>
                    <button 
                      onClick={resetGame}
                      className="px-8 py-3 bg-emerald-500 hover:bg-emerald-400 text-neutral-900 font-bold rounded-full transition-all transform hover:scale-105 active:scale-95"
                    >
                      START GAME
                    </button>
                  </>
                )}

                {status === 'PAUSED' && (
                  <>
                    <Pause size={48} className="text-cyan-400 mb-4" />
                    <h2 className="text-2xl font-bold mb-4">Paused</h2>
                    <button 
                      onClick={() => setStatus('PLAYING')}
                      className="px-8 py-3 bg-cyan-500 hover:bg-cyan-400 text-neutral-900 font-bold rounded-full transition-all transform hover:scale-105 active:scale-95"
                    >
                      RESUME
                    </button>
                  </>
                )}

                {status === 'GAME_OVER' && (
                  <>
                    <RotateCcw size={48} className="text-rose-400 mb-4" />
                    <h2 className="text-3xl font-bold text-rose-400 mb-2">GAME OVER</h2>
                    <p className="text-neutral-400 mb-6">Final Score: {score}</p>
                    <button 
                      onClick={resetGame}
                      className="px-8 py-3 bg-rose-500 hover:bg-rose-400 text-white font-bold rounded-full transition-all transform hover:scale-105 active:scale-95"
                    >
                      TRY AGAIN
                    </button>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Controls & Settings */}
      <div className="mt-8 w-full max-w-md grid grid-cols-2 gap-8">
        {/* Difficulty Select */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-neutral-400 text-xs uppercase tracking-widest font-bold">
            <Settings2 size={14} />
            <span>Difficulty</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SPEEDS) as Array<keyof typeof SPEEDS>).map((level) => (
              <button
                key={level}
                onClick={() => setDifficulty(level)}
                disabled={status === 'PLAYING'}
                className={`px-3 py-1 text-xs rounded-md border transition-all ${
                  difficulty === level 
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' 
                    : 'border-white/10 text-neutral-500 hover:border-white/20'
                } disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        {/* Mobile Controls Hint */}
        <div className="flex flex-col gap-3 items-end">
          <div className="text-neutral-400 text-xs uppercase tracking-widest font-bold">
            Controls
          </div>
          <div className="grid grid-cols-3 gap-1">
            <div />
            <div className="p-2 bg-neutral-800 rounded border border-white/5 flex items-center justify-center">
              <ChevronUp size={16} className="text-neutral-500" />
            </div>
            <div />
            <div className="p-2 bg-neutral-800 rounded border border-white/5 flex items-center justify-center">
              <ChevronLeft size={16} className="text-neutral-500" />
            </div>
            <div className="p-2 bg-neutral-800 rounded border border-white/5 flex items-center justify-center">
              <ChevronDown size={16} className="text-neutral-500" />
            </div>
            <div className="p-2 bg-neutral-800 rounded border border-white/5 flex items-center justify-center">
              <ChevronRight size={16} className="text-neutral-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Instructions */}
      <p className="mt-12 text-neutral-500 text-xs font-mono">
        USE ARROW KEYS TO MOVE • SPACE TO PAUSE/START
      </p>
    </div>
  );
}
