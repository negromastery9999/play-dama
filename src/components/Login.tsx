import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAppStore } from '../store';

export default function Login() {
  const { login, isLoadingAuth, effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async () => {
    setIsLoading(true);
    try { await login(); } finally { setIsLoading(false); }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6"
      style={{ background: isDark ? 'linear-gradient(135deg, #1a1614 0%, #252220 50%, #1a1614 100%)' : 'linear-gradient(135deg, #e8f5e9 0%, #c8e6c9 50%, #a5d6a7 100%)' }}>

      {/* Animated Board Mini */}
      <motion.div className="mb-8" initial={{ opacity: 0, scale: 0.8, rotate: -5 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.6, type: 'spring', stiffness: 200 }}>
        <div className="grid grid-cols-4 gap-0.5 p-2.5 rounded-xl" style={{ background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.5)', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
          {Array.from({ length: 16 }).map((_, i) => {
            const row = Math.floor(i / 4), col = i % 4;
            const isDarkSq = (row + col) % 2 === 1;
            return (
              <motion.div key={i} className="w-9 h-9 flex items-center justify-center rounded-sm" style={{ backgroundColor: isDarkSq ? '#739552' : '#ebecd0' }}
                initial={{ opacity: 0, scale: 0 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.3 + i * 0.03 }}>
                {isDarkSq && row < 1 && <div className="w-5 h-5 rounded-full" style={{ backgroundColor: '#5a3a1a', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />}
                {isDarkSq && row > 2 && <div className="w-5 h-5 rounded-full" style={{ backgroundColor: '#f0d9b5', boxShadow: '0 1px 3px rgba(0,0,0,0.3)' }} />}
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* Branding */}
      <motion.div className="text-center mb-8" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <h1 className="text-4xl font-black" style={{ color: isDark ? '#fff' : '#1a1614' }}>
          Dama<span style={{ color: '#81b64c' }}>.com</span>
        </h1>
        <p className="text-sm mt-2" style={{ color: isDark ? '#8a8580' : '#666' }}>The Filipino Dama Platform</p>
      </motion.div>

      {/* Features */}
      <motion.div className="grid grid-cols-4 gap-2 mb-8 max-w-sm w-full" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.5 }}>
        {[
          { icon: '⚔️', label: 'Ranked' },
          { icon: '🔁', label: 'Reverse' },
          { icon: '🤖', label: 'Bots' },
          { icon: '🏆', label: 'Leaderboard' },
        ].map(f => (
          <div key={f.label} className="text-center py-3 px-2 rounded-xl" style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.6)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}` }}>
            <div className="text-xl mb-1">{f.icon}</div>
            <div className="text-[10px] font-medium" style={{ color: isDark ? '#ccc' : '#333' }}>{f.label}</div>
          </div>
        ))}
      </motion.div>

      {/* Login Button */}
      <motion.div className="w-full max-w-sm" initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5, duration: 0.5 }}>
        <button className="w-full flex items-center justify-center gap-3 py-3.5 px-6 rounded-xl font-semibold text-white transition-all btn-primary"
          onClick={handleLogin} disabled={isLoading || isLoadingAuth}>
          {(isLoading || isLoadingAuth) ? (
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="w-5 h-5"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
              Sign in with Google
            </>
          )}
        </button>
        <p className="text-center text-[10px] mt-4" style={{ color: isDark ? '#444' : '#999' }}>By signing in, you agree to our Terms of Service</p>
      </motion.div>

      {/* Footer */}
      <motion.p className="mt-10 text-[10px]" style={{ color: isDark ? '#333' : '#999' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }}>
        Filipino Dama · Flying Kings · Reverse Dama · Play Online
      </motion.p>
    </div>
  );
}
