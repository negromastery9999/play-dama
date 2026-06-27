import { useAppStore } from '../store';
import { getRatingTier, getRatingTierColor, getRatingTierLabel, GameVariant, MatchHistoryEntry } from '../game/types';
import { MatchHistoryService } from '../services';

export default function Profile() {
  const { user, effectiveTheme } = useAppStore();
  if (!user) return null;
  const isDark = effectiveTheme === 'dark';
  const tier = getRatingTier(user.rating);
  const tc = getRatingTierColor(tier);
  const history = MatchHistoryService.getHistory(user.uid);

  const stats = [
    { label: 'Rating', value: user.rating, color: tc },
    { label: 'Highest', value: user.highestRating, color: '#81b64c' },
    { label: 'Games', value: user.totalGames },
    { label: 'Wins', value: user.wins, color: '#81b64c' },
    { label: 'Losses', value: user.losses, color: '#ef4444' },
    { label: 'Draws', value: user.draws, color: '#f59e0b' },
    { label: 'Win Rate', value: `${user.winRate}%` },
    { label: 'Streak', value: user.currentStreak },
    { label: 'Best Streak', value: user.bestStreak, color: '#81b64c' },
  ];

  const cardBg = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.8)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';

  return (
    <div className="space-y-5">
      {/* Profile Header */}
      <div className="rounded-xl p-6 text-center relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${tc}10, ${isDark ? '#252220' : '#fff'})`, border: `1px solid ${tc}25` }}>
        {user.isPremium && (
          <div className="absolute top-3 right-3"><span className="premium-badge text-[10px] px-2 py-0.5 rounded-full font-bold">✨ PRO</span></div>
        )}
        <img src={user.avatar} alt="" className="w-20 h-20 rounded-full mx-auto mb-3" style={{ borderWidth: 3, borderColor: user.isPremium ? '#ffd700' : tc }}
          onError={e => { (e.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect fill="#81b64c" width="80" height="80"/><text x="40" y="50" text-anchor="middle" fill="white" font-size="30">${user.username[0]}</text></svg>`)}`; }} />
        <h2 className="text-xl font-bold" style={{ color: isDark ? '#fff' : '#1a1614' }}>{user.username}</h2>
        <div className="flex items-center justify-center gap-2 mt-1">
          <span className="text-xs px-2 py-0.5 rounded font-bold" style={{ backgroundColor: `${tc}18`, color: tc }}>{getRatingTierLabel(tier)}</span>
          <span className="text-sm font-bold" style={{ color: tc }}>{user.rating}</span>
        </div>
        <div className="flex items-center justify-center gap-4 mt-2 text-[10px]" style={{ color: '#8a8580' }}>
          <span>🇵🇭 {user.country}</span>
          <span>📅 {new Date(user.dateJoined).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Stats */}
      <div>
        <h3 className="text-[10px] font-bold uppercase tracking-wider px-1 mb-2" style={{ color: '#8a8580' }}>Statistics</h3>
        <div className="grid grid-cols-3 gap-2">
          {stats.map(s => (
            <div key={s.label} className="rounded-lg p-2.5" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
              <div className="text-[10px]" style={{ color: '#8a8580' }}>{s.label}</div>
              <div className="text-base font-bold" style={{ color: s.color || (isDark ? '#fff' : '#1a1614') }}>{s.value}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Match History */}
      <div>
        <h3 className="text-[10px] font-bold uppercase tracking-wider px-1 mb-2" style={{ color: '#8a8580' }}>Match History</h3>
        <div className="rounded-xl overflow-hidden" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
          {history.length === 0 && <div className="py-8 text-center text-sm" style={{ color: '#8a8580' }}>No games played yet</div>}
          {history.map(m => <MatchRow key={m.id} match={m} isDark={isDark} />)}
        </div>
      </div>

      {/* Achievements */}
      <div className="rounded-xl p-6 text-center" style={{ background: cardBg, border: `1px solid ${cardBorder}` }}>
        <div className="text-3xl mb-2">🏆</div>
        <p className="text-sm" style={{ color: '#8a8580' }}>Achievements coming soon</p>
      </div>
    </div>
  );
}

function MatchRow({ match, isDark }: { match: MatchHistoryEntry; isDark: boolean }) {
  const rc = { win: '#81b64c', loss: '#ef4444', draw: '#f59e0b' };
  const rb = { win: 'rgba(129,182,76,0.1)', loss: 'rgba(239,68,68,0.1)', draw: 'rgba(245,158,11,0.1)' };
  const vl = match.variant === GameVariant.REVERSE ? ' 🔁' : '';
  const ml = { ranked: 'Ranked', normal: 'Normal', bot: 'Bot' }[match.mode];
  return (
    <div className="flex items-center gap-3 px-4 py-2.5" style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'}` }}>
      <div className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0" style={{ backgroundColor: rb[match.result], color: rc[match.result] }}>{match.result[0].toUpperCase()}</div>
      <div className="flex-1 min-w-0">
        <div className="text-xs font-medium truncate" style={{ color: isDark ? '#ddd' : '#222' }}>{match.opponentUsername}{vl}</div>
        <div className="flex items-center gap-2 text-[10px]" style={{ color: '#8a8580' }}>
          <span>{ml}</span><span>·</span><span>{match.moves} moves</span><span>·</span><span>{fmtDur(match.duration)}</span>
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="text-xs font-semibold" style={{ color: rc[match.result] }}>{match.ratingChange > 0 ? '+' : ''}{match.ratingChange || 0}</div>
        <div className="text-[10px]" style={{ color: '#8a8580' }}>{new Date(match.date).toLocaleDateString()}</div>
      </div>
    </div>
  );
}

function fmtDur(s: number): string { return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`; }
