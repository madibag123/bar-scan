import { useState, useEffect } from 'react';
import { Scanner } from './components/Scanner';
import { History } from './components/History';
import { ScannedItem } from './types';
import { Scan, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

export default function App() {
  const [history, setHistory] = useState<ScannedItem[]>([]);

  // Load history from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('scan_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse history', e);
      }
    }
  }, []);

  // Save history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('scan_history', JSON.stringify(history));
  }, [history]);

  const handleScan = (data: string, format: string) => {
    // Check if duplicate of last scan to avoid spam
    if (history.length > 0 && history[0].data === data) return;

    const newItem: ScannedItem = {
      id: crypto.randomUUID(),
      data,
      format,
      timestamp: Date.now(),
    };
    setHistory(prev => [newItem, ...prev].slice(0, 50)); // Keep last 50
    
    // Simple haptic feedback if available
    if ('vibrate' in navigator) {
      navigator.vibrate(100);
    }
  };

  const deleteItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const clearHistory = () => {
    if (window.confirm('Are you sure you want to clear your scan history?')) {
      setHistory([]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="pt-12 pb-8 px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-slate-100 mb-6"
        >
          <Sparkles size={16} className="text-brand-500" />
          <span className="text-xs font-bold text-slate-600 uppercase tracking-widest">Next-Gen Scanning</span>
        </motion.div>
        
        <motion.h1 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-4xl md:text-5xl font-display font-black text-slate-900 mb-4 tracking-tight"
        >
          Scan<span className="text-brand-500">Master</span> Pro
        </motion.h1>
        <p className="text-slate-500 max-w-sm mx-auto font-medium">
          The fastest way to scan barcodes and QR codes with professional precision.
        </p>
      </header>

      <main className="px-6 max-w-4xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Scanner Section */}
          <section className="sticky top-8">
            <Scanner onScan={handleScan} />
            
            <div className="mt-8 flex items-center justify-center gap-8 px-4 py-6 bg-white/50 rounded-3xl border border-slate-200/50 backdrop-blur-sm">
              <div className="text-center">
                <p className="text-2xl font-display font-bold text-slate-800">{history.length}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Scans</p>
              </div>
              <div className="w-px h-8 bg-slate-200" />
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-brand-50 rounded-full flex items-center justify-center text-brand-500">
                  <Scan size={20} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-bold text-slate-700 leading-tight">Auto-Detect</p>
                  <p className="text-[10px] text-slate-400 font-medium">All Formats Supported</p>
                </div>
              </div>
            </div>
          </section>

          {/* History Section */}
          <section>
            <History 
              items={history} 
              onDelete={deleteItem} 
              onClear={clearHistory} 
            />
          </section>
        </div>
      </main>

      {/* Footer Branding */}
      <footer className="mt-20 text-center px-6">
        <p className="text-slate-400 text-xs font-medium">
          &copy; {new Date().getFullYear()} ScanMaster Pro. Secure & Private.
        </p>
      </footer>
    </div>
  );
}
