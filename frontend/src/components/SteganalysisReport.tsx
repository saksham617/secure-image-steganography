import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, ShieldCheck, BarChart2 } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface SteganalysisProps {
  stats: {
    modification_ratio?: number;
    steganalysis?: {
      histogram_difference: {
        red_difference: number;
        green_difference: number;
        blue_difference: number;
        average_percentage: number;
      };
      chi_square: number;
      histogram_data: Array<{
        intensity: number;
        orig_r: number;
        steg_r: number;
        orig_g: number;
        steg_g: number;
        orig_b: number;
        steg_b: number;
      }>;
    };
  };
}

const getResistanceInfo = (avgDiff: number) => {
  if (avgDiff < 0.05) return { label: 'Excellent Resistance', color: 'text-green-600 dark:text-green-400 bg-green-600/10 dark:bg-green-400/10 border-green-600/20 dark:border-green-400/20', icon: <ShieldCheck className="text-green-600 dark:text-green-400" /> };
  if (avgDiff < 0.15) return { label: 'Good Resistance', color: 'text-blue-600 dark:text-blue-400 bg-blue-600/10 dark:bg-blue-400/10 border-blue-600/20 dark:border-blue-400/20', icon: <ShieldCheck className="text-blue-600 dark:text-blue-400" /> };
  if (avgDiff < 0.5) return { label: 'Moderate Resistance', color: 'text-yellow-600 dark:text-yellow-400 bg-yellow-600/10 dark:bg-yellow-400/10 border-yellow-600/20 dark:border-yellow-400/20', icon: <ShieldAlert className="text-yellow-600 dark:text-yellow-400" /> };
  return { label: 'Weak Resistance', color: 'text-red-600 dark:text-red-400 bg-red-600/10 dark:bg-red-400/10 border-red-600/20 dark:border-red-400/20', icon: <ShieldAlert className="text-red-600 dark:text-red-400" /> };
};

const SteganalysisReport: React.FC<SteganalysisProps> = ({ stats }) => {
  if (!stats.steganalysis || stats.modification_ratio === undefined) return null;

  const { histogram_difference, chi_square, histogram_data } = stats.steganalysis;
  const resistance = getResistanceInfo(histogram_difference.average_percentage);
  const isResistant = histogram_difference.average_percentage < 0.5;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass-panel p-6 rounded-xl mt-8"
    >
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <h3 className="text-xl font-bold flex items-center gap-2">
          <BarChart2 className="text-primary" /> Steganalysis Resistance Report
        </h3>
        <div className={`px-4 py-2 rounded-full text-sm font-bold border flex items-center gap-2 ${resistance.color}`}>
          {resistance.icon} {resistance.label}
        </div>
      </div>

      <div className="p-4 bg-glassHover border border-border rounded-lg mb-6 text-sm text-textMuted">
        {isResistant ? (
          "The stego image exhibits minimal statistical deviation from the original image, indicating strong resistance to histogram-based steganalysis."
        ) : (
          "The stego image shows measurable statistical changes that may increase detectability."
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="p-4 bg-glassBg rounded-lg border border-border">
          <div className="text-sm text-textMuted mb-1">Modification Ratio</div>
          <div className="text-2xl font-mono text-textMain mb-1">{stats.modification_ratio.toFixed(4)}%</div>
          <div className="text-xs text-textMuted">Percentage of total pixels altered.</div>
        </div>
        
        <div className="p-4 bg-glassBg rounded-lg border border-border">
          <div className="text-sm text-textMuted mb-1">Avg Histogram Difference</div>
          <div className="text-2xl font-mono text-textMain mb-1">{histogram_difference.average_percentage.toFixed(4)}%</div>
          <div className="text-xs text-textMuted">Overall histogram deviation percentage.</div>
        </div>

        <div className="p-4 bg-glassBg rounded-lg border border-border">
          <div className="text-sm text-textMuted mb-1">Chi-Square Score</div>
          <div className="text-2xl font-mono text-textMain mb-1">{chi_square.toFixed(2)}</div>
          <div className="text-xs text-textMuted">Statistical divergence test value. Lower is better.</div>
        </div>
      </div>

      <div>
        <h4 className="text-lg font-bold mb-4 text-textMain">Interactive Histogram Overlays</h4>
        <div className="flex flex-col gap-6">
          
          {/* Red Channel */}
          <div className="bg-glassBg rounded-xl border border-border p-4">
            <h5 className="text-sm font-bold text-red-400 mb-2 text-center">Red Channel</h5>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={histogram_data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="intensity" stroke="var(--color-text-muted)" tick={{fontSize: 12}} />
                  <YAxis stroke="var(--color-text-muted)" tick={{fontSize: 12}} />
                  <Tooltip contentStyle={{backgroundColor: 'var(--color-glass-bg)', borderColor: 'var(--color-border)'}} />
                  <Legend />
                  <Line type="monotone" dataKey="orig_r" name="Original Red" stroke="#ef4444" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="steg_r" name="Stego Red" stroke="var(--color-text-main)" strokeDasharray="5 5" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Green Channel */}
          <div className="bg-glassBg rounded-xl border border-border p-4">
            <h5 className="text-sm font-bold text-green-400 mb-2 text-center">Green Channel</h5>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={histogram_data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="intensity" stroke="var(--color-text-muted)" tick={{fontSize: 12}} />
                  <YAxis stroke="var(--color-text-muted)" tick={{fontSize: 12}} />
                  <Tooltip contentStyle={{backgroundColor: 'var(--color-glass-bg)', borderColor: 'var(--color-border)'}} />
                  <Legend />
                  <Line type="monotone" dataKey="orig_g" name="Original Green" stroke="#22c55e" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="steg_g" name="Stego Green" stroke="var(--color-text-main)" strokeDasharray="5 5" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Blue Channel */}
          <div className="bg-glassBg rounded-xl border border-border p-4">
            <h5 className="text-sm font-bold text-blue-400 mb-2 text-center">Blue Channel</h5>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={histogram_data} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                  <XAxis dataKey="intensity" stroke="var(--color-text-muted)" tick={{fontSize: 12}} />
                  <YAxis stroke="var(--color-text-muted)" tick={{fontSize: 12}} />
                  <Tooltip contentStyle={{backgroundColor: 'var(--color-glass-bg)', borderColor: 'var(--color-border)'}} />
                  <Legend />
                  <Line type="monotone" dataKey="orig_b" name="Original Blue" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="steg_b" name="Stego Blue" stroke="var(--color-text-main)" strokeDasharray="5 5" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>
      </div>

    </motion.div>
  );
};

export default SteganalysisReport;


