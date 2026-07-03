import React, { useState } from 'react';
import { Upload, Lock, Hash, Type } from 'lucide-react';
import GridVisualizer from './GridVisualizer';
import StatsDashboard from './StatsDashboard';
import SteganalysisReport from './SteganalysisReport';
import { hideMessage, getBfsDemoData } from '../api';

const HideTab: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [prime, setPrime] = useState('');
  const [message, setMessage] = useState('');
  const [roots, setRoots] = useState<{x: number, y: number}[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);
  const [visData, setVisData] = useState<any>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [streamingProgress, setStreamingProgress] = useState<{percent: number, currentX: number, currentY: number} | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);
      setPreviewUrl(URL.createObjectURL(f));
    }
  };

  const handleLoadUrl = async (url: string) => {
    if (!url) return;
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch image from URL");
      const blob = await res.blob();
      const filename = url.substring(url.lastIndexOf('/') + 1) || 'image.png';
      const fileType = blob.type || 'image/png';
      const f = new File([blob], filename, { type: fileType });
      setFile(f);
      setPreviewUrl(URL.createObjectURL(f));
    } catch (err: any) {
      setError("Failed to load image from URL: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRootsChange = async (newRoots: {x: number, y: number}[]) => {
    setRoots(newRoots);
    if (newRoots.length === 3) {
      try {
        const data = await getBfsDemoData(newRoots);
        setVisData(data);
      } catch (err) {
        console.error("Failed to load BFS demo", err);
      }
    } else {
      setVisData(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !password || !prime || !message || roots.length !== 3) {
      setError("Please fill all fields and select 3 roots on the grid.");
      return;
    }
    
    setLoading(true);
    setError(null);
    setResult(null);
    setStreamingProgress({ percent: 0, currentX: 0, currentY: 0 });
    
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('password', password);
      formData.append('prime', prime);
      formData.append('message', message);
      
      const flatRoots = roots.map(r => `${r.x},${r.y}`).join(',');
      formData.append('roots', flatRoots);
      
      const response = await fetch('http://127.0.0.1:5000/api/hide-stream', {
        method: 'POST',
        body: formData
      });
      
      if (!response.ok || !response.body) {
        throw new Error("Failed to start stream");
      }
      
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      
      let done = false;
      let buffer = '';
      
      while (!done) {
        const { value, done: readerDone } = await reader.read();
        done = readerDone;
        if (value) {
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n\n');
          buffer = lines.pop() || '';
          
          for (const line of lines) {
            if (line.trim().startsWith('data: ')) {
              try {
                const data = JSON.parse(line.trim().substring(6));
                if (data.type === 'progress') {
                  setStreamingProgress({
                    percent: Math.min((data.visited / data.total) * 100, 100),
                    currentX: data.current_x,
                    currentY: data.current_y
                  });
                } else if (data.type === 'complete') {
                  setResult({ success: true, ...data });
                  setStreamingProgress(null);
                } else if (data.error) {
                  setError(data.error);
                  setStreamingProgress(null);
                }
              } catch (e) {
                console.error("JSON parse error on streaming chunk", e);
              }
            }
          }
        }
      }
    } catch (err: any) {
      setError(err.message);
      setStreamingProgress(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Form Section */}
        <div className="glass-panel p-6 rounded-xl">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <Lock className="text-primary" /> Hide Secret Message
          </h2>
          
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm text-textMuted mb-1">Cover Image (PNG/JPG)</label>
              <div className="relative border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center hover:border-primary/50 transition-colors cursor-pointer bg-glassHover"
                   onClick={() => document.getElementById('image-upload')?.click()}>
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="h-32 object-contain mb-2 rounded" />
                ) : (
                  <Upload size={48} className="text-textMuted mb-2" />
                )}
                <span className="text-sm text-textMuted">{file ? file.name : 'Click to upload or drag and drop'}</span>
                <input id="image-upload" type="file" accept="image/png, image/jpeg" className="hidden" onChange={handleFileChange} />
              </div>
              <div className="flex flex-col sm:flex-row gap-2 mt-3" onClick={e => e.stopPropagation()}>
                <input 
                  type="text" 
                  value={imageUrl} 
                  onChange={e => setImageUrl(e.target.value)} 
                  placeholder="Or enter image URL..." 
                  className="glass-input flex-1 px-3 py-1.5 text-sm"
                />
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => handleLoadUrl(imageUrl)} 
                    className="btn-outline py-1.5 px-3 text-sm flex-1 whitespace-nowrap"
                  >
                    Load URL
                  </button>
                  <button 
                    type="button" 
                    onClick={() => {
                      setImageUrl('/test_cover.png');
                      handleLoadUrl('/test_cover.png');
                    }} 
                    className="btn-outline py-1.5 px-3 text-sm text-primary border-primary/20 flex-1 whitespace-nowrap"
                  >
                    Use Sample
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-textMuted mb-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted" size={18} />
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required
                         className="glass-input w-full pl-10 pr-4 py-3" placeholder="Secret Key" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-textMuted mb-1">Prime Number</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted" size={18} />
                  <input type="number" value={prime} onChange={e => setPrime(e.target.value)} required
                         className="glass-input w-full pl-10 pr-4 py-3" placeholder="e.g. 17" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm text-textMuted mb-1">Secret Message</label>
              <div className="relative">
                <Type className="absolute left-3 top-4 text-textMuted" size={18} />
                <textarea value={message} onChange={e => setMessage(e.target.value)} required rows={4}
                          className="glass-input w-full pl-10 pr-4 py-3 resize-none" placeholder="Enter the secret message to hide..." />
              </div>
            </div>

            {error && <div className="p-3 rounded bg-danger/20 text-danger border border-danger/30 text-sm">{error}</div>}

            <button type="submit" disabled={loading} className="btn-primary w-full mt-2 relative overflow-hidden h-12">
              {streamingProgress ? (
                <>
                  <div className="absolute inset-y-0 left-0 bg-white/20 transition-all duration-300 ease-out" style={{ width: `${streamingProgress.percent}%` }}></div>
                  <span className="relative z-10">Embedding... {Math.round(streamingProgress.percent)}%</span>
                </>
              ) : loading ? 'Processing...' : 'Encrypt & Embed Message'}
            </button>
            
            {streamingProgress && (
              <div className="text-xs text-textMuted text-center mt-1">
                Currently processing pixel: ({streamingProgress.currentX}, {streamingProgress.currentY})
              </div>
            )}
          </form>
        </div>

        {/* Visualizer Section */}
        <div className="flex flex-col gap-4">
          <GridVisualizer onRootsChange={handleRootsChange} mode="select" />
          
          {visData && (
            <GridVisualizer onRootsChange={() => {}} visualizationData={visData} mode="view" />
          )}
        </div>
      </div>
      
      {/* Results Section */}
      {result && result.success && (
        <div className="animate-fade-in flex flex-col gap-8 mt-8">
          <StatsDashboard stats={result.stats} />
          <SteganalysisReport stats={result.stats} />
          
          <div className="glass-panel p-6 rounded-xl">
            <h3 className="text-xl font-bold mb-4">Stego Image (Result)</h3>
            <div className="flex flex-col md:flex-row gap-8 items-center justify-center">
              <div className="flex flex-col items-center">
                <span className="text-sm text-textMuted mb-2">Original</span>
                <img src={previewUrl!} alt="Original" className="max-w-xs rounded-lg shadow-lg border border-border" />
              </div>
              <div className="flex flex-col items-center">
                <span className="text-sm text-primary font-bold mb-2">Stego Image (Download)</span>
                <a href={result.stego_image} download="stego_image.png">
                  <img src={result.stego_image} alt="Stego" className="max-w-xs rounded-lg shadow-[0_0_20px_rgba(0,240,255,0.4)] cursor-pointer hover:scale-105 transition-transform" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HideTab;

