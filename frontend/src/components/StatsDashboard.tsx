import React from 'react';
import { motion } from 'framer-motion';
import { BarChart3, HardDrive, Network, Image as ImageIcon } from 'lucide-react';

interface StatsProps {
  stats: {
    width: number;
    height: number;
    total_pixels: number;
    capacity_bytes: number;
    used_bytes: number;
    nodes_visited: number;
    modified_pixels: number;
    mse?: number;
    psnr?: number;
  };
}

const getQualityLabel = (psnr: number) => {
  if (psnr === Infinity || psnr > 50) return 'Excellent';
  if (psnr >= 40) return 'Very Good';
  if (psnr >= 30) return 'Acceptable';
  return 'Poor';
};

const getQualityColor = (psnr: number) => {
  if (psnr === Infinity || psnr > 50) return 'text-green-600 dark:text-green-400 bg-green-600/10 dark:bg-green-400/10 border-green-600/20 dark:border-green-400/20';
  if (psnr >= 40) return 'text-blue-600 dark:text-blue-400 bg-blue-600/10 dark:bg-blue-400/10 border-blue-600/20 dark:border-blue-400/20';
  if (psnr >= 30) return 'text-yellow-600 dark:text-yellow-400 bg-yellow-600/10 dark:bg-yellow-400/10 border-yellow-600/20 dark:border-yellow-400/20';
  return 'text-red-600 dark:text-red-400 bg-red-600/10 dark:bg-red-400/10 border-red-600/20 dark:border-red-400/20';
};

const StatsDashboard: React.FC<StatsProps> = ({ stats }) => {
  const usagePercentage = ((stats.used_bytes / stats.capacity_bytes) * 100).toFixed(2);
  const modifiedPercentage = ((stats.modified_pixels / stats.total_pixels) * 100).toFixed(2);

  const statCards = [
    {
      title: 'Image Dimensions',
      value: `${stats.width} × ${stats.height}`,
      icon: <ImageIcon className="text-primary" />,
    },
    {
      title: 'Payload Size',
      value: `${stats.used_bytes} B`,
      subValue: `of ${stats.capacity_bytes} B`,
      icon: <HardDrive className="text-secondary" />,
    },
    {
      title: 'BFS Nodes Visited',
      value: stats.nodes_visited.toLocaleString(),
      icon: <Network className="text-primary" />,
    },
    {
      title: 'Pixels Modified',
      value: `${stats.modified_pixels.toLocaleString()}`,
      subValue: `${modifiedPercentage}% of total`,
      icon: <BarChart3 className="text-secondary" />,
    }
  ];

  return (
    <div className="w-full">
      <h3 className="text-xl font-bold mb-4 text-textMain">Encryption Statistics</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {statCards.map((card, i) => (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            key={i} 
            className="glass-panel p-4 rounded-xl flex items-start gap-4"
          >
            <div className="p-3 bg-glassBg rounded-lg border border-border">
              {card.icon}
            </div>
            <div>
              <p className="text-sm text-textMuted">{card.title}</p>
              <p className="text-lg font-bold text-textMain">{card.value}</p>
              {card.subValue && <p className="text-xs text-primary">{card.subValue}</p>}
            </div>
          </motion.div>
        ))}
      </div>

      <div className="glass-panel p-6 rounded-xl">
        <div className="flex justify-between text-sm mb-2">
          <span className="text-textMuted">Storage Capacity Used</span>
          <span className="font-bold text-primary">{usagePercentage}%</span>
        </div>
        <div className="w-full bg-surface rounded-full h-3 mb-1 overflow-hidden border border-border">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${usagePercentage}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="bg-gradient-to-r from-primary to-secondary h-3 rounded-full"
          ></motion.div>
        </div>
      </div>

      {stats.mse !== undefined && stats.psnr !== undefined && (
        <div className="glass-panel p-6 rounded-xl mt-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-lg font-bold text-textMain">Image Quality Metrics</h4>
            <div className={`px-3 py-1 rounded-full text-xs font-bold border ${getQualityColor(stats.psnr)}`}>
              Quality: {getQualityLabel(stats.psnr)}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-glassBg rounded-lg border border-border">
              <div className="text-sm text-textMuted mb-1">MSE (Mean Squared Error)</div>
              <div className="text-2xl font-mono text-textMain mb-2">{stats.mse.toFixed(6)}</div>
              <div className="text-xs text-textMuted">Measures average pixel error introduced during embedding. (Lower is better)</div>
            </div>
            
            <div className="p-4 bg-glassBg rounded-lg border border-border">
              <div className="text-sm text-textMuted mb-1">PSNR (Peak Signal-to-Noise Ratio)</div>
              <div className="text-2xl font-mono text-textMain mb-2">
                {stats.psnr === Infinity ? 'Infinity' : `${stats.psnr.toFixed(2)} dB`}
              </div>
              <div className="text-xs text-textMuted">Measures similarity between original and stego image. (Higher is better)</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StatsDashboard;


