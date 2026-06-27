import { useState } from 'react';
import { useAppStore } from '../store';
import { LeaderboardService } from '../services';
import { getRatingTier, getRatingTierColor } from '../game/types';

export default function Leaderboard() {
  const { user, effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const [page, setPage] = useState(0);
  const pageSize = 20;
  const entries = LeaderboardService.getLeaderboard();
  const paged = entries.slice(page * pageSize, (page + 1) * pageSize);
  const totalPages = Math.ceil(entries.length / pageSize);
  const userRank = user ? entries.findIndex(e => e.uid === user.uid) + 1 : 0;
  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.8)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';

  return (
    <div className="space-y-4">
      <div className="text-center">
        <h1 className="text-xl font-bold" style={{ color: isDark ? '#fff' : '#1a1614' }}>🏆 Leaderboard</h1>
        {userRank > 0 && <p className="text-sm mt-1" style={{ color: '#8a8580' }}>Your rank: <span className="font-bold" style={{ color: '#81b64c' }}>#{userRank}</span></p>}
      </div>

      {/* Top 3 Podium */}
      {page === 0 && entries.length >= 3 && (
        <div className="flex items-end justify-center gap-3 py-4">
          {[1, 0, 2].map(idx => {
            const e = entries[idx];
            if (!e) return null;
            const t = getRatingTier(e.rating);
            const tc = getRatingTierColor(t);
            const isFirst = idx === 0;
            return (
              <div key={e.uid} className="flex flex-col items-center" style={{ order: idx === 0 ? 2 : idx === 1 ? 1 : 3 }}>
                <div className="text-xl mb-1">{['🥇', '🥈', '🥉'][idx]}</div>
                <img src={e.avatar} alt="" className={`rounded-full border-2 ${isFirst ? 'w-14 h-14' : 'w-11 h-11'}`} style={{ borderColor: tc }}
                  onError={ev => { (ev.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect fill="#81b64c" width="40" height="40"/><text x="20" y="25" text-anchor="middle" fill="white" font-size="16">${e.username[0]}</text></svg>`)}`; }} />
                <div className={`font-semibold mt-1 ${isFirst ? 'text-sm' : 'text-xs'}`} style={{ color: isDark ? '#fff' : '#1a1614' }}>{e.username}</div>
                <div className="text-xs font-bold" style={{ color: tc }}>{e.rating}</div>
                <div className="w-16 mt-2 rounded-t-lg" style={{ height: isFirst ? 50 : 35, background: `linear-gradient(to top, ${tc}33, ${tc}0a)` }} />
              </div>
            );
          })}
        </div>
      )}

      {/* Table */}
      <div className="rounded-xl overflow-hidden" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
        <div className="flex items-center px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: '#8a8580', borderBottom: `1px solid ${cardBorder}` }}>
          <span className="w-8">#</span><span className="flex-1">Player</span><span className="w-14 text-right">Rating</span><span className="w-14 text-right hidden sm:block">Win%</span>
        </div>
        {paged.map(entry => {
          const isUser = user && entry.uid === user.uid;
          const t = getRatingTier(entry.rating);
          const tc = getRatingTierColor(t);
          return (
            <div key={entry.uid} className="flex items-center px-4 py-2.5" style={{ borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)'}`, background: isUser ? (isDark ? 'rgba(129,182,76,0.06)' : 'rgba(129,182,76,0.04)') : 'transparent' }}>
              <span className="w-8 text-sm font-bold" style={{ color: entry.rank <= 3 ? tc : '#8a8580' }}>{entry.rank}</span>
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <img src={entry.avatar} alt="" className="w-7 h-7 rounded-full shrink-0"
                  onError={ev => { (ev.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect fill="#81b64c" width="40" height="40"/><text x="20" y="25" text-anchor="middle" fill="white" font-size="16">${entry.username[0]}</text></svg>`)}`; }} />
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate" style={{ color: isDark ? '#fff' : '#1a1614' }}>
                    {entry.username}{isUser && <span className="text-[10px] ml-1" style={{ color: '#81b64c' }}>(You)</span>}
                  </div>
                  <div className="text-[10px]" style={{ color: '#8a8580' }}>{entry.wins}W / {entry.losses}L</div>
                </div>
              </div>
              <span className="w-14 text-right text-sm font-bold" style={{ color: tc }}>{entry.rating}</span>
              <span className="w-14 text-right text-[10px] hidden sm:block" style={{ color: '#8a8580' }}>{entry.winRate}%</span>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ background: cardBg, color: page === 0 ? '#444' : (isDark ? '#ccc' : '#333') }} disabled={page === 0} onClick={() => setPage(p => Math.max(0, p - 1))}>← Prev</button>
          <span className="text-[10px]" style={{ color: '#8a8580' }}>Page {page + 1} of {totalPages}</span>
          <button className="px-3 py-1.5 rounded-lg text-xs font-medium" style={{ background: cardBg, color: page >= totalPages - 1 ? '#444' : (isDark ? '#ccc' : '#333') }} disabled={page >= totalPages - 1} onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}>Next →</button>
        </div>
      )}
    </div>
  );
}
