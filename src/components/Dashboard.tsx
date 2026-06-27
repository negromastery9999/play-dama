import { motion } from 'framer-motion';
import { useAppStore } from '../store';
import { GameMode, BotDifficulty, GameVariant, getRatingTier, getRatingTierColor, getRatingTierLabel, Page, MatchHistoryEntry } from '../game/types';
import { MatchHistoryService } from '../services';

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  const { effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  return (
    <motion.div className="rounded-xl p-3 card-hover" style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.8)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'}` }} whileHover={{ y: -2 }}>
      <div className="text-[10px] font-medium uppercase tracking-wider" style={{ color: '#8a8580' }}>{label}</div>
      <div className="text-lg font-bold mt-0.5" style={{ color: color || (isDark ? '#fff' : '#1a1614') }}>{value}</div>
    </motion.div>
  );
}

function PlayCard({ icon, title, subtitle, onClick, gradient, delay }: { icon: string; title: string; subtitle: string; onClick: () => void; gradient: string; delay: number }) {
  const { effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  return (
    <motion.button className="flex items-center gap-3 w-full p-4 rounded-xl text-left transition-all card-hover"
      style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.9)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)'}` }}
      whileHover={{ y: -2, boxShadow: `0 8px 25px ${gradient}22` }} whileTap={{ scale: 0.98 }}
      onClick={onClick} initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}>
      <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0" style={{ background: `${gradient}18` }}>{icon}</div>
      <div>
        <div className="text-sm font-semibold" style={{ color: isDark ? '#fff' : '#1a1614' }}>{title}</div>
        <div className="text-xs" style={{ color: '#8a8580' }}>{subtitle}</div>
      </div>
    </motion.button>
  );
}

function RatingChart({ currentRating, highestRating }: { currentRating: number; highestRating: number }) {
  const { effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const points: { x: number; y: number }[] = [];
  let rating = Math.min(currentRating, 1000);
  for (let i = 0; i < 20; i++) { rating += (Math.random() - 0.4) * 30; rating = Math.max(800, Math.min(highestRating + 50, rating)); points.push({ x: i, y: rating }); }
  points[19].y = currentRating;
  const minR = Math.min(...points.map(p => p.y)) - 20;
  const maxR = Math.max(...points.map(p => p.y)) + 20;
  const range = maxR - minR || 1;
  const w = 280, h = 80;
  const pd = points.map((p, i) => { const x = (i / 19) * w; const y = h - ((p.y - minR) / range) * h; return `${i === 0 ? 'M' : 'L'} ${x} ${y}`; }).join(' ');
  const ad = pd + ` L ${w} ${h} L 0 ${h} Z`;
  return (
    <div className="rounded-xl p-4" style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.8)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'}` }}>
      <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: '#8a8580' }}>Rating Progress</div>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        <defs><linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#81b64c" stopOpacity="0.3" /><stop offset="100%" stopColor="#81b64c" stopOpacity="0" /></linearGradient></defs>
        <path d={ad} fill="url(#rg)" /><path d={pd} fill="none" stroke="#81b64c" strokeWidth="2" />
        <circle cx={w} cy={h - ((currentRating - minR) / range) * h} r="3" fill="#81b64c" />
      </svg>
    </div>
  );
}

function RecentMatches() {
  const { user, effectiveTheme, setCurrentPage } = useAppStore();
  if (!user) return null;
  const isDark = effectiveTheme === 'dark';
  const history = MatchHistoryService.getHistory(user.uid).slice(0, 5);
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.8)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'}` }}>
      <div className="flex items-center justify-between px-4 py-3">
        <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: '#8a8580' }}>Recent Matches</span>
        <button className="text-xs font-medium" style={{ color: '#81b64c' }} onClick={() => setCurrentPage(Page.PROFILE)}>View All</button>
      </div>
      {history.map(m => <MatchRow key={m.id} match={m} isDark={isDark} />)}
    </div>
  );
}

function MatchRow({ match, isDark }: { match: MatchHistoryEntry; isDark: boolean }) {
  const rc = { win: '#81b64c', loss: '#ef4444', draw: '#f59e0b' };
  const rb = { win: 'rgba(129,182,76,0.1)', loss: 'rgba(239,68,68,0.1)', draw: 'rgba(245,158,11,0.1)' };
  const variantLabel = match.variant === GameVariant.REVERSE ? ' 🔁' : '';
  return (
    <div className="flex items-center gap-3 px-4 py-2.5" style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'}` }}>
      <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0" style={{ backgroundColor: rb[match.result], color: rc[match.result] }}>{match.result[0].toUpperCase()}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium truncate" style={{ color: isDark ? '#ddd' : '#222' }}>{match.opponentUsername}{variantLabel}</div>
        <div className="text-[10px]" style={{ color: '#8a8580' }}>{match.mode.charAt(0).toUpperCase() + match.mode.slice(1)} · {match.moves} moves</div>
      </div>
      <div className="text-right">
        <div className="text-xs font-semibold" style={{ color: rc[match.result] }}>{match.ratingChange > 0 ? '+' : ''}{match.ratingChange}</div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user, effectiveTheme, createBotGame, startMatchmaking, gameVariant, setGameVariant } = useAppStore();
  if (!user) return null;
  const isDark = effectiveTheme === 'dark';
  const tier = getRatingTier(user.rating);
  const tc = getRatingTierColor(tier);
  const isReverse = gameVariant === GameVariant.REVERSE;

  return (
    <div className="space-y-5">
      {/* Rating Header */}
      <motion.div className="text-center" initial={{ opacity: 0, y: -15 }} animate={{ opacity: 1, y: 0 }}>
        <motion.div className="inline-flex items-center gap-2 px-4 py-2 rounded-full mb-2" style={{ background: `${tc}14`, border: `1px solid ${tc}28` }} whileHover={{ scale: 1.05 }}>
          <span className="text-xs font-bold" style={{ color: tc }}>{getRatingTierLabel(tier)}</span>
          <span className="text-lg font-black" style={{ color: tc }}>{user.rating}</span>
        </motion.div>
        <h1 className="text-xl font-bold" style={{ color: isDark ? '#fff' : '#1a1614' }}>Welcome, {user.username}!</h1>
      </motion.div>

      {/* Variant Selector */}
      <motion.div className="rounded-xl p-1 flex gap-1" style={{ background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'}` }} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <button className="flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2"
          style={{ background: !isReverse ? 'rgba(129,182,76,0.15)' : 'transparent', color: !isReverse ? '#81b64c' : '#8a8580', border: !isReverse ? '1px solid rgba(129,182,76,0.25)' : '1px solid transparent' }}
          onClick={() => setGameVariant(GameVariant.CLASSIC)}>
          ♟️ Classic Dama
        </button>
        <button className="flex-1 py-2.5 px-3 rounded-lg text-sm font-semibold transition-all flex items-center justify-center gap-2"
          style={{ background: isReverse ? 'rgba(245,158,11,0.15)' : 'transparent', color: isReverse ? '#f59e0b' : '#8a8580', border: isReverse ? '1px solid rgba(245,158,11,0.25)' : '1px solid transparent' }}
          onClick={() => setGameVariant(GameVariant.REVERSE)}>
          🔁 Reverse Dama
        </button>
      </motion.div>

      {/* Variant Description */}
      <motion.p className="text-xs text-center px-2" style={{ color: '#8a8580' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }}>
        {isReverse ? 'Goal: Lose all your pieces first to win! Capturing is still mandatory.' : 'Traditional Filipino Dama with Flying Kings. Capture all opponent pieces to win.'}
      </motion.p>

      {/* Play Cards */}
      <div className="space-y-2">
        <h2 className="text-[10px] font-bold uppercase tracking-wider px-1" style={{ color: '#8a8580' }}>
          {isReverse ? 'Reverse Dama' : 'Classic Dama'}
        </h2>
        <PlayCard icon="⚔️" title="Ranked Match" subtitle="Compete for rating points" onClick={() => startMatchmaking(GameMode.RANKED)} gradient="#81b64c" delay={0.2} />
        <PlayCard icon="🎲" title="Normal Match" subtitle="Casual play, no rating changes" onClick={() => startMatchmaking(GameMode.NORMAL)} gradient="#3b82f6" delay={0.25} />
        <div className="grid grid-cols-3 gap-2">
          <PlayCard icon="🤖" title="vs Bot" subtitle="Easy" onClick={() => createBotGame(BotDifficulty.EASY)} gradient="#22c55e" delay={0.3} />
          <PlayCard icon="🤖" title="vs Bot" subtitle="Medium" onClick={() => createBotGame(BotDifficulty.MEDIUM)} gradient="#f59e0b" delay={0.35} />
          <PlayCard icon="🤖" title="vs Bot" subtitle="Hard" onClick={() => createBotGame(BotDifficulty.HARD)} gradient="#ef4444" delay={0.4} />
        </div>
      </div>

      {/* Stats */}
      <div>
        <h2 className="text-[10px] font-bold uppercase tracking-wider px-1 mb-2" style={{ color: '#8a8580' }}>Statistics</h2>
        <div className="grid grid-cols-3 gap-2">
          <StatCard label="Games" value={user.totalGames} />
          <StatCard label="Wins" value={user.wins} color="#81b64c" />
          <StatCard label="Losses" value={user.losses} color="#ef4444" />
          <StatCard label="Draws" value={user.draws} color="#f59e0b" />
          <StatCard label="Win Rate" value={`${user.winRate}%`} />
          <StatCard label="Streak" value={user.currentStreak} color="#81b64c" />
        </div>
      </div>

      <RatingChart currentRating={user.rating} highestRating={user.highestRating} />
      <RecentMatches />
    </div>
  );
}
