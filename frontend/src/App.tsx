import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Lock, Eye, Image as ImageIcon, Music, Sun, Moon } from 'lucide-react';
import HideTab from './components/HideTab';
import RevealTab from './components/RevealTab';
import AudioHideTab from './components/AudioHideTab';
import AudioRevealTab from './components/AudioRevealTab';

function App() {
  const [activeTab, setActiveTab] = useState<'hide' | 'reveal'>('hide');
  const [stegoType, setStegoType] = useState<'image' | 'audio'>('image');
  
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  return (
    <div className="min-h-screen bg-background relative overflow-hidden font-sans text-textMain transition-colors duration-300">
      {/* Background decorations */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-primary/20 blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-secondary/20 blur-[120px] rounded-full pointer-events-none" />
      
      {/* Theme Toggle Button */}
      <button 
        onClick={toggleTheme}
        className="absolute top-6 right-6 p-3 rounded-full bg-glassBg border border-border hover:border-borderHover text-textMain z-50 shadow-lg transition-all duration-300 backdrop-blur-md"
        aria-label="Toggle Theme"
      >
        {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
      </button>

      <div className="container mx-auto px-4 py-12 relative z-10 flex flex-col items-center">
        
        {/* Header */}
        <header className="text-center mb-12 mt-4">
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="inline-flex items-center justify-center p-4 bg-glassBg rounded-2xl border border-border mb-6 shadow-[0_0_30px_rgba(0,240,255,0.05)] backdrop-blur-sm"
          >
            <Shield size={48} className="text-primary mr-4" />
            <h1 className="text-4xl md:text-5xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary tracking-tight">
              Secure Image Steganography
            </h1>
          </motion.div>
          <p className="text-textMuted max-w-2xl mx-auto text-lg">
            Hide your secret messages inside images using LSB embedding guided by Breadth First Search (BFS) and AES encryption.
          </p>
        </header>

        {/* Steganography Type Selector */}
        <div className="flex bg-glassBg p-1 rounded-xl border border-border mb-6 w-full max-w-sm mx-auto backdrop-blur-sm">
          <button
            onClick={() => setStegoType('image')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-semibold transition-all ${
              stegoType === 'image' 
                ? 'bg-gradient-to-r from-primary/90 to-secondary/90 text-white shadow-lg' 
                : 'text-textMuted hover:text-textMain hover:bg-glassHover'
            }`}
          >
            <ImageIcon size={18} /> Image
          </button>
          <button
            onClick={() => setStegoType('audio')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-semibold transition-all ${
              stegoType === 'audio' 
                ? 'bg-gradient-to-r from-secondary/90 to-primary/90 text-white shadow-lg' 
                : 'text-textMuted hover:text-textMain hover:bg-glassHover'
            }`}
          >
            <Music size={18} /> Audio
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-glassBg p-1 rounded-xl border border-border mb-12 w-full max-w-sm mx-auto backdrop-blur-sm">
          <button
            onClick={() => setActiveTab('hide')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-semibold transition-all ${
              activeTab === 'hide' 
                ? 'bg-gradient-to-r from-primary/90 to-secondary/90 text-white shadow-lg' 
                : 'text-textMuted hover:text-textMain hover:bg-glassHover'
            }`}
          >
            <Lock size={18} /> Hide
          </button>
          <button
            onClick={() => setActiveTab('reveal')}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-lg font-semibold transition-all ${
              activeTab === 'reveal' 
                ? 'bg-gradient-to-r from-secondary/90 to-primary/90 text-white shadow-lg' 
                : 'text-textMuted hover:text-textMain hover:bg-glassHover'
            }`}
          >
            <Eye size={18} /> Reveal
          </button>
        </div>

        {/* Main Content Area */}
        <main className="w-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="w-full"
            >
              {stegoType === 'image' ? (
                activeTab === 'hide' ? <HideTab /> : <RevealTab />
              ) : (
                activeTab === 'hide' ? <AudioHideTab /> : <AudioRevealTab />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
        
        {/* Footer */}
        <footer className="mt-24 text-center text-textMuted text-sm border-t border-border pt-8 w-full">
          <p>DAA Demonstration Project • Secure Image Steganography using BFS Visualization</p>
        </footer>
      </div>
    </div>
  );
}

export default App;
