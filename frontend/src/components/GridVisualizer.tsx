import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { motion } from 'framer-motion';

interface Point {
  x: number;
  y: number;
}

interface StepData {
  current: [number, number] | null;
  queue: [number, number][];
  visited: [number, number][];
}

interface GridVisualizerProps {
  onRootsChange: (roots: Point[]) => void;
  visualizationData?: {
    width: number;
    height: number;
    steps: StepData[];
  } | null;
  mode: 'select' | 'view';
}

const GridVisualizer: React.FC<GridVisualizerProps> = ({ onRootsChange, visualizationData, mode }) => {
  const GRID_SIZE = 20;
  const [roots, setRoots] = useState<Point[]>([]);
  
  // Animation state
  const [currentStep, setCurrentStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const timerRef = useRef<number | null>(null);

  const handleCellClick = (x: number, y: number) => {
    if (mode !== 'select') return;
    
    const exists = roots.find(p => p.x === x && p.y === y);
    let newRoots: Point[];
    if (exists) {
      newRoots = roots.filter(p => !(p.x === x && p.y === y));
    } else {
      if (roots.length < 3) {
        newRoots = [...roots, { x, y }];
      } else {
        return;
      }
    }
    setRoots(newRoots);
    onRootsChange(newRoots);
  };

  useEffect(() => {
    if (isPlaying && visualizationData) {
      const baseSpeed = 100; // ms
      timerRef.current = window.setTimeout(() => {
        setCurrentStep(prev => {
          if (prev >= visualizationData.steps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, baseSpeed / speedMultiplier);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [isPlaying, currentStep, visualizationData, speedMultiplier]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const resetAnimation = () => {
    setIsPlaying(false);
    setCurrentStep(0);
  };

  const getCellClasses = (x: number, y: number) => {
    if (mode === 'select' || !visualizationData || visualizationData.steps.length === 0) {
      const isRoot = roots.some(p => p.x === x && p.y === y);
      return isRoot ? 'bg-primary shadow-md' : 'bg-surface hover:bg-gray-100 dark:hover:bg-surface/80';
    }

    const step = visualizationData.steps[currentStep];
    if (!step) return 'bg-surface';

    const isCurrent = step.current && step.current[0] === x && step.current[1] === y;
    const isQueued = step.queue.some(p => p[0] === x && p[1] === y);
    const isVisited = step.visited.some(p => p[0] === x && p[1] === y);

    if (isCurrent) return 'bg-orange-500 shadow-md';
    if (isVisited) return 'bg-success/80';
    if (isQueued) return 'bg-yellow-400';
    
    return 'bg-surface';
  };

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto glass-panel p-6 rounded-xl">
      <div className="flex justify-between items-center w-full mb-4">
        <div>
          <h3 className="text-xl font-bold text-textMain">BFS Map Configuration</h3>
          {mode === 'select' && (
            <p className="text-sm text-textMuted">Select exactly 3 starting points ({roots.length}/3)</p>
          )}
        </div>
        
        {mode === 'view' && visualizationData && (
          <div className="flex gap-2">
            <select 
              className="glass-input py-1 px-2 text-sm cursor-pointer"
              value={speedMultiplier}
              onChange={(e) => setSpeedMultiplier(Number(e.target.value))}
            >
              <option value={0.5}>0.5x</option>
              <option value={1}>1x</option>
              <option value={2}>2x</option>
              <option value={5}>5x</option>
            </select>
            <button onClick={resetAnimation} className="p-2 bg-surface border border-border rounded hover:bg-glassHover text-textMain"><RotateCcw size={18} /></button>
            <button onClick={togglePlay} className="p-2 bg-primary/20 text-primary border border-primary/20 rounded hover:bg-primary/30">
              {isPlaying ? <Pause size={18} /> : <Play size={18} />}
            </button>
          </div>
        )}
      </div>

      <div className="grid gap-[2px] bg-gray-200 dark:bg-white/10 p-[2px] rounded-lg shadow-inner" 
           style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))` }}>
        {Array.from({ length: GRID_SIZE * GRID_SIZE }).map((_, i) => {
          const x = i % GRID_SIZE;
          const y = Math.floor(i / GRID_SIZE);
          return (
            <motion.div
              key={i}
              whileHover={{ scale: mode === 'select' ? 1.1 : 1 }}
              onClick={() => handleCellClick(x, y)}
              className={`w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 rounded-sm cursor-pointer transition-colors duration-150 ${getCellClasses(x, y)}`}
            />
          );
        })}
      </div>
      
      {mode === 'view' && (
        <div className="flex gap-4 mt-4 text-xs font-mono text-textMuted">
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-surface border border-border"></div> Unvisited</div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-yellow-400 border border-yellow-500"></div> Queued</div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-orange-500 border border-orange-600"></div> Current</div>
          <div className="flex items-center gap-1"><div className="w-3 h-3 bg-success/80 border border-success"></div> Visited</div>
        </div>
      )}
    </div>
  );
};

export default GridVisualizer;

