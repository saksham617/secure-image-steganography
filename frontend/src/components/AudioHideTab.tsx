import React, { useState } from 'react';
import { Upload, Lock, Hash, Type, Music } from 'lucide-react';
import AudioStatsDashboard from './AudioStatsDashboard';
import { hideAudioMessage } from '../api';

const AudioHideTab: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [prime, setPrime] = useState('');
  const [message, setMessage] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<any>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      if (!f.name.toLowerCase().endsWith('.wav')) {
        setError('Only WAV files are supported for audio steganography.');
        setFile(null);
        return;
      }
      setError(null);
      setFile(f);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !password || !prime || !message) {
      setError("Please fill all fields and upload a WAV file.");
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
      formData.append('message', message);
      
      const data = await hideAudioMessage(formData);
      setResult(data);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 w-full max-w-4xl mx-auto">
      {/* Form Section */}
      <div className="glass-panel p-6 rounded-xl">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-primary">
          <Music className="text-primary" /> Hide Secret Message in Audio
        </h2>
        
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block text-sm text-textMuted mb-1">Cover Audio (WAV only)</label>
            <div className="relative border-2 border-dashed border-border rounded-xl p-8 flex flex-col items-center justify-center hover:border-primary/50 transition-colors cursor-pointer bg-glassHover"
                 onClick={() => document.getElementById('audio-upload')?.click()}>
              <Upload size={48} className="text-textMuted mb-2" />
              <span className="text-sm text-textMuted font-bold mb-1">{file ? file.name : 'Click to upload or drag and drop'}</span>
              {!file && <span className="text-xs text-textMuted">Only .wav format is supported to prevent compression loss</span>}
              <input id="audio-upload" type="file" accept="audio/wav" className="hidden" onChange={handleFileChange} />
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

          <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
            {loading ? 'Processing...' : 'Encrypt & Embed Message'}
          </button>
        </form>
      </div>
      
      {/* Results Section */}
      {result && result.success && (
        <div className="animate-fade-in flex flex-col gap-8 mt-4">
          <AudioStatsDashboard stats={result.stats} />
          
          <div className="glass-panel p-6 rounded-xl text-center">
            <h3 className="text-xl font-bold mb-4 text-primary">Stego Audio Generated Successfully!</h3>
            <p className="text-textMuted mb-6">Your secret message is now embedded securely in the WAV file.</p>
            <a href={result.stego_audio} download="stego_audio.wav" className="inline-block btn-primary shadow-[0_0_20px_rgba(0,240,255,0.4)]">
              Download Stego Audio
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default AudioHideTab;

