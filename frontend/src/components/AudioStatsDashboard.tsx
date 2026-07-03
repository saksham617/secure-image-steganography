import React from 'react';
import { motion } from 'framer-motion';
import { BarChart3, HardDrive, Music } from 'lucide-react';

interface AudioStatsProps {
  stats: {
    total_samples: number;
    capacity_bytes: number;
    used_bytes: number;
    modified_samples: number;
    mse?: number;
    snr?: number;
  };
}

const getQualityLabel = (snr: number) => {
  if (snr === Infinity || snr > 40) return 'Excellent';
  if (snr >= 30) return 'Good';
  if (snr >= 20) return 'Acceptable';
  return 'Poor';
};

const getQualityColor = (snr: number) => {
  if (snr === Infinity || snr > 40) return 'text-green-600 dark:text-green-400 bg-green-600/10 dark:bg-green-400/10 border-green-600/20 dark:border-green-400/20';
  if (snr >= 30) return 'text-blue-600 dark:text-blue-400 bg-blue-600/10 dark:bg-blue-400/10 border-blue-600/20 dark:border-blue-400/20';
  if (snr >= 20) return 'text-yellow-600 dark:text-yellow-400 bg-yellow-600/10 dark:bg-yellow-400/10 border-yellow-600/20 dark:border-yellow-400/20';
  return 'text-red-600 dark:text-red-400 bg-red-600/10 dark:bg-red-400/10 border-red-600/20 dark:border-red-400/20';
};

const AudioStatsDashboard: React.FC<AudioStatsProps> = ({ stats }) => {
  const usagePercentage = ((stats.used_bytes / stats.capacity_bytes) * 100).toFixed(2);
  const modifiedPercentage = ((stats.modified_samples / stats.total_samples) * 100).toFixed(2);

  const statCards = [
    {
      title: 'Total Samples',
      value: `${stats.total_samples.toLocaleString()}`,
      icon: <Music className="text-primary" />,
    },
    {
      title: 'Payload Size',
      value: `${stats.used_bytes} B`,
      subValue: `of ${stats.capacity_bytes} B capacity`,
      icon: <HardDrive className="text-secondary" />,
    },
    {
      title: 'Samples Modified',
      value: `${stats.modified_samples.toLocaleString()}`,
      subValue: `${modifiedPercentage}% of total`,
      icon: <BarChart3 className="text-secondary" />,
    }
  ];

  return (
    <div className="w-full">
      <h3 className="text-xl font-bold mb-4 text-textMain">Audio Encryption Statistics</h3>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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

      {stats.mse !== undefined && stats.snr !== undefined && (
        <div className="glass-panel p-6 rounded-xl mt-6">
          <div className="flex justify-between items-center mb-4">
            <h4 className="text-lg font-bold text-textMain">Audio Quality Metrics</h4>
            <div className={`px-3 py-1 rounded-full text-xs font-bold border ${getQualityColor(stats.snr)}`}>
              Quality: {getQualityLabel(stats.snr)}
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-glassBg rounded-lg border border-border">
              <div className="text-sm text-textMuted mb-1">MSE (Mean Squared Error)</div>
              <div className="text-2xl font-mono text-textMain mb-2">{stats.mse.toFixed(6)}</div>
              <div className="text-xs text-textMuted">Measures average distortion introduced to the audio samples. (Lower is better)</div>
            </div>
            
            <div className="p-4 bg-glassBg rounded-lg border border-border">
              <div className="text-sm text-textMuted mb-1">SNR (Signal-to-Noise Ratio)</div>
              <div className="text-2xl font-mono text-textMain mb-2">
                {stats.snr === Infinity ? 'Infinity' : `${stats.snr.toFixed(2)} dB`}
              </div>
              <div className="text-xs text-textMuted">Measures similarity between original and stego audio. (Higher is better)</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AudioStatsDashboard;


