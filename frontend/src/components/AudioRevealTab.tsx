import React, { useState } from 'react';
import { Upload, Lock, Hash, Eye, Music } from 'lucide-react';
import { revealAudioMessage } from '../api';

const AudioRevealTab: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [prime, setPrime] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      if (!f.name.toLowerCase().endsWith('.wav')) {
        setError('Only WAV files are supported.');
        setFile(null);
        return;
      }
      setError(null);
      setFile(f);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !password || !prime) {
      setError("Please fill all fields and upload the stego WAV file.");
      return;
    }
    
    setLoading(true);
    setError(null);
    setResult(null);
    
    try {
      const formData = new FormData();
      formData.append('audio', file);
      formData.append('password', password);
      formData.append('prime', prime);
      
      const data = await revealAudioMessage(formData);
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
    <div className="flex flex-col gap-8 w-full max-w-4xl mx-auto">
      {/* Form Section */}
      <div className="glass-panel p-6 rounded-xl border border-secondary/30 shadow-[0_0_15px_rgba(138,43,226,0.1)]">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-secondary">
          <Music /> Reveal Secret Message from Audio
        </h2>
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm text-textMuted mb-1">Stego Audio (WAV)</label>
            <div className="relative border-2 border-dashed border-secondary/30 rounded-xl p-8 flex flex-col items-center justify-center hover:border-secondary/50 transition-colors cursor-pointer bg-glassHover"
                 onClick={() => document.getElementById('audio-upload-reveal')?.click()}>
              <Upload size={48} className="text-secondary/50 mb-2" />
              <span className="text-sm text-textMuted font-bold mb-1">{file ? file.name : 'Upload the stego WAV file'}</span>
              <input id="audio-upload-reveal" type="file" accept="audio/wav" className="hidden" onChange={handleFileChange} />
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

export default AudioRevealTab;

