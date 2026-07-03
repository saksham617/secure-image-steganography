import React, { useState } from 'react';
import { Upload, Lock, Hash, Eye } from 'lucide-react';
import GridVisualizer from './GridVisualizer';
import { revealMessage, getBfsDemoData } from '../api';

const RevealTab: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [password, setPassword] = useState('');
  const [prime, setPrime] = useState('');
  const [roots, setRoots] = useState<{x: number, y: number}[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [visData, setVisData] = useState<any>(null);
  const [imageUrl, setImageUrl] = useState('');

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
    if (!file || !password || !prime || roots.length !== 3) {
      setError("Please fill all fields and select the 3 roots on the grid.");
      return;
    }
    
    setLoading(true);
    setError(null);
    setResult(null);
    
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('password', password);
      formData.append('prime', prime);
      
      const flatRoots = roots.map(r => `${r.x},${r.y}`).join(',');
      formData.append('roots', flatRoots);
      
      const data = await revealMessage(formData);
      if (data.success) {
        setResult(data.message);
      }
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full max-w-6xl mx-auto">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Form Section */}
        <div className="glass-panel p-6 rounded-xl border border-secondary/30 shadow-[0_0_15px_rgba(138,43,226,0.1)]">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-secondary">
            <Eye /> Reveal Secret Message
          </h2>
          
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label className="block text-sm text-textMuted mb-1">Stego Image (PNG)</label>
              <div className="relative border-2 border-dashed border-secondary/30 rounded-xl p-8 flex flex-col items-center justify-center hover:border-secondary/50 transition-colors cursor-pointer bg-glassHover"
                   onClick={() => document.getElementById('image-upload-reveal')?.click()}>
                {previewUrl ? (
                  <img src={previewUrl} alt="Preview" className="h-32 object-contain mb-2 rounded" />
                ) : (
                  <Upload size={48} className="text-secondary/50 mb-2" />
                )}
                <span className="text-sm text-textMuted">{file ? file.name : 'Upload the generated stego image'}</span>
                <input id="image-upload-reveal" type="file" accept="image/png, image/jpeg" className="hidden" onChange={handleFileChange} />
              </div>
              <div className="flex flex-col sm:flex-row gap-2 mt-3" onClick={e => e.stopPropagation()}>
                <input 
                  type="text" 
                  value={imageUrl} 
                  onChange={e => setImageUrl(e.target.value)} 
                  placeholder="Or enter image URL..." 
                  className="glass-input flex-1 px-3 py-1.5 text-sm focus:border-secondary focus:ring-secondary"
                />
                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => handleLoadUrl(imageUrl)} 
                    className="btn-outline py-1.5 px-3 text-sm flex-1 whitespace-nowrap hover:border-secondary/50"
                  >
                    Load URL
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
                         className="glass-input w-full pl-10 pr-4 py-3 focus:border-secondary focus:ring-secondary" placeholder="Secret Key" />
                </div>
              </div>
              <div>
                <label className="block text-sm text-textMuted mb-1">Prime Number</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-textMuted" size={18} />
                  <input type="number" value={prime} onChange={e => setPrime(e.target.value)} required
                         className="glass-input w-full pl-10 pr-4 py-3 focus:border-secondary focus:ring-secondary" placeholder="e.g. 17" />
                </div>
              </div>
            </div>

            {error && <div className="p-3 rounded bg-danger/20 text-danger border border-danger/30 text-sm">{error}</div>}

            <button type="submit" disabled={loading} className="btn-primary from-secondary/80 to-primary/80 hover:from-secondary hover:to-primary mt-4 shadow-[0_0_15px_rgba(138,43,226,0.3)] hover:shadow-[0_0_25px_rgba(138,43,226,0.5)]">
              {loading ? 'Decrypting...' : 'Extract & Reveal'}
            </button>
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
      
      {/* Result Section */}
      {result && (
        <div className="animate-fade-in glass-panel p-8 rounded-xl border border-success/30 bg-success/5 shadow-[0_0_30px_rgba(0,255,102,0.1)] text-center">
          <h3 className="text-xl font-bold mb-4 text-success flex items-center justify-center gap-2">
            <Lock size={24} className="text-success" /> Decryption Successful!
          </h3>
          <div className="p-6 bg-black/40 rounded-lg border border-border text-xl font-mono text-textMain inline-block w-full max-w-3xl whitespace-pre-wrap text-left">
            {result}
          </div>
        </div>
      )}
    </div>
  );
};

export default RevealTab;

