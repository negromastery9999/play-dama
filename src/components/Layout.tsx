import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppStore } from '../store';
import { Page, GameMode } from '../game/types';
import Dashboard from './Dashboard';
import GameView from './GameView';
import Profile from './Profile';
import Leaderboard from './Leaderboard';
import Settings from './Settings';
import ThemeStore from './ThemeStore';

function MatchmakingOverlay() {
  const { matchmakingState, matchmakingMode, matchmakingStartTime, cancelMatchmaking, effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (matchmakingState !== 'searching') return;
    const i = setInterval(() => setElapsed(Math.floor((Date.now() - matchmakingStartTime) / 1000)), 1000);
    return () => clearInterval(i);
  }, [matchmakingState, matchmakingStartTime]);
  if (matchmakingState === 'idle') return null;
  return (
    <motion.div className="fixed inset-0 z-40 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.75)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.div className="text-center p-8 rounded-2xl max-w-xs mx-4" style={{ background: isDark ? '#252220' : '#fff', boxShadow: '0 8px 40px rgba(0,0,0,0.4)' }} initial={{ scale: 0.8, y: 20 }} animate={{ scale: 1, y: 0 }}>
        {matchmakingState === 'searching' ? (
          <>
            <div className="flex justify-center mb-5"><div className="relative"><div className="w-16 h-16 rounded-full border-4 border-t-green-500 border-r-green-500/30 border-b-green-500/30 border-l-green-500/30 animate-spin" /><div className="absolute inset-0 flex items-center justify-center"><span className="text-2xl">⚔️</span></div></div></div>
            <h3 className="text-lg font-bold mb-1" style={{ color: isDark ? '#fff' : '#1a1614' }}>Finding Opponent</h3>
            <p className="text-xs mb-1" style={{ color: '#8a8580' }}>{matchmakingMode === GameMode.RANKED ? 'Ranked Match' : 'Normal Match'}</p>
            <p className="text-2xl font-mono font-bold mb-3" style={{ color: '#81b64c' }}>{Math.floor(elapsed / 60)}:{(elapsed % 60).toString().padStart(2, '0')}</p>
            <button className="w-full py-2.5 rounded-lg font-semibold text-sm border" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', color: isDark ? '#ccc' : '#333' }} onClick={cancelMatchmaking}>Cancel</button>
          </>
        ) : (
          <><motion.div className="text-4xl mb-3" animate={{ scale: [1, 1.2, 1] }} transition={{ duration: 0.5, repeat: 2 }}>🎉</motion.div><h3 className="text-lg font-bold mb-1" style={{ color: '#81b64c' }}>Opponent Found!</h3><p className="text-sm" style={{ color: '#8a8580' }}>Starting game...</p></>
        )}
      </motion.div>
    </motion.div>
  );
}

function NotificationToast() {
  const { notifications, markNotificationRead, effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const unread = notifications.filter(n => !n.read).slice(0, 3);
  return (
    <div className="fixed top-16 right-4 z-50 space-y-2 max-w-xs">
      <AnimatePresence>
        {unread.map(n => (
          <motion.div key={n.id} className="flex items-start gap-3 p-3 rounded-lg shadow-lg cursor-pointer card-hover"
            style={{ background: isDark ? '#252220' : '#fff', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}` }}
            initial={{ opacity: 0, x: 100 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 100 }} onClick={() => markNotificationRead(n.id)}>
            <span className="text-lg">{n.type === 'game_found' ? '🎮' : n.type === 'rating_changed' ? '📊' : n.type === 'match_completed' ? '🏆' : 'ℹ️'}</span>
            <div><div className="text-sm font-medium" style={{ color: isDark ? '#fff' : '#1a1614' }}>{n.title}</div><div className="text-xs" style={{ color: '#8a8580' }}>{n.message}</div></div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

const NAV_ITEMS = [
  { page: Page.DASHBOARD, icon: '🏠', label: 'Home' },
  { page: Page.PLAY, icon: '⚔️', label: 'Play' },
  { page: Page.PROFILE, icon: '👤', label: 'Profile' },
  { page: Page.LEADERBOARD, icon: '🏆', label: 'Ranks' },
  { page: Page.STORE, icon: '🎨', label: 'Themes' },
  { page: Page.SETTINGS, icon: '⚙️', label: 'Settings' },
];

export default function Layout() {
  const { user, currentPage, setCurrentPage, logout, effectiveTheme, sidebarOpen, toggleSidebar } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  if (!user) return null;

  const renderContent = () => {
    switch (currentPage) {
      case Page.DASHBOARD: case Page.PLAY: return <Dashboard />;
      case Page.GAME: return <GameView />;
      case Page.PROFILE: return <Profile />;
      case Page.LEADERBOARD: return <Leaderboard />;
      case Page.SETTINGS: return <Settings />;
      case Page.STORE: return <ThemeStore />;
      default: return <Dashboard />;
    }
  };

  const navBg = isDark ? '#252220' : '#fff';
  const borderCol = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
  const textCol = isDark ? '#fff' : '#1a1614';
  const textCol2 = '#8a8580';

  return (
    <div className="h-screen flex flex-col theme-transition" style={{ backgroundColor: isDark ? '#1a1614' : '#f5f3f0' }}>
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2.5 shrink-0" style={{ backgroundColor: navBg, borderBottom: `1px solid ${borderCol}`, boxShadow: isDark ? '0 2px 8px rgba(0,0,0,0.3)' : '0 1px 4px rgba(0,0,0,0.04)' }}>
        <div className="flex items-center gap-3">
          <button className="md:hidden p-1" onClick={toggleSidebar}>
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke={textCol} strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>
          </button>
          <div className="text-lg font-black cursor-pointer" style={{ color: textCol }} onClick={() => setCurrentPage(Page.DASHBOARD)}>
            Dama<span style={{ color: '#81b64c' }}>.com</span>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          {user.isPremium && <span className="text-[10px] px-2 py-0.5 rounded-full premium-badge font-bold">✨ PRO</span>}
          <div className="text-sm font-bold" style={{ color: '#81b64c' }}>{user.rating}</div>
          <div className="relative">
            <img src={user.avatar} alt="" className="w-8 h-8 rounded-full border-2 border-green-600"
              onError={e => { (e.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect fill="#81b64c" width="40" height="40"/><text x="20" y="25" text-anchor="middle" fill="white" font-size="16">${user.username[0]}</text></svg>`)}`; }} />
          </div>
          <button className="p-1.5 rounded-lg" style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)' }} onClick={logout} title="Logout">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke={textCol2} strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
          </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Desktop Sidebar */}
        <nav className="hidden md:flex flex-col w-44 shrink-0 p-2 gap-0.5 overflow-y-auto" style={{ backgroundColor: navBg, borderRight: `1px solid ${borderCol}` }}>
          {NAV_ITEMS.map(item => (
            <button key={item.page} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${currentPage === item.page ? 'font-semibold' : ''}`}
              style={{ backgroundColor: currentPage === item.page ? 'rgba(129,182,76,0.12)' : 'transparent', color: currentPage === item.page ? '#81b64c' : textCol2 }}
              onClick={() => setCurrentPage(item.page)}>
              <span>{item.icon}</span><span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Mobile Sidebar */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div className="fixed inset-0 z-30 md:hidden" style={{ backgroundColor: 'rgba(0,0,0,0.5)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={toggleSidebar} />
              <motion.nav className="fixed left-0 top-0 bottom-0 z-40 md:hidden w-52 p-3 flex flex-col gap-0.5" style={{ backgroundColor: navBg, boxShadow: '4px 0 20px rgba(0,0,0,0.3)' }} initial={{ x: -208 }} animate={{ x: 0 }} exit={{ x: -208 }} transition={{ type: 'spring', stiffness: 300, damping: 30 }}>
                <div className="px-3 py-3 mb-2"><span className="text-lg font-black" style={{ color: textCol }}>Dama<span style={{ color: '#81b64c' }}>.com</span></span></div>
                {NAV_ITEMS.map(item => (
                  <button key={item.page} className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium w-full"
                    style={{ backgroundColor: currentPage === item.page ? 'rgba(129,182,76,0.12)' : 'transparent', color: currentPage === item.page ? '#81b64c' : textCol2 }}
                    onClick={() => setCurrentPage(item.page)}>
                    <span>{item.icon}</span><span>{item.label}</span>
                  </button>
                ))}
                <div className="mt-auto pt-4" style={{ borderTop: `1px solid ${borderCol}` }}>
                  <button className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium w-full" style={{ color: '#ef4444' }} onClick={logout}>
                    <span>🚪</span><span>Logout</span>
                  </button>
                </div>
              </motion.nav>
            </>
          )}
        </AnimatePresence>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3 md:p-5" style={{ backgroundColor: isDark ? '#1a1614' : '#f5f3f0' }}>
          <div className={`mx-auto ${currentPage === Page.GAME ? 'max-w-xl' : 'max-w-lg'}`}>
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden flex shrink-0" style={{ backgroundColor: navBg, borderTop: `1px solid ${borderCol}` }}>
        {NAV_ITEMS.slice(0, 5).map(item => (
          <button key={item.page} className="flex-1 flex flex-col items-center gap-0.5 py-2 transition-all"
            style={{ color: currentPage === item.page ? '#81b64c' : '#666' }}
            onClick={() => setCurrentPage(item.page)}>
            <span className="text-base">{item.icon}</span>
            <span className="text-[9px] font-medium">{item.label}</span>
          </button>
        ))}
      </nav>

      <MatchmakingOverlay />
      <NotificationToast />
    </div>
  );
}
