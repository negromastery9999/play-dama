import { motion } from 'framer-motion';
import { useAppStore } from '../store';
import { BOARD_THEMES, PIECE_THEMES, canUseTheme } from '../themes';
import { PieceType } from '../game/types';

function WoodenMini({ isP1, isK }: { isP1: boolean; isK: boolean }) {
  return (
    <svg width="32" height="32" viewBox="0 0 100 100">
      <ellipse cx={50} cy={56} rx={38} ry={30} fill={isP1 ? '#a0704a' : '#1a0a00'} />
      <ellipse cx={50} cy={50} rx={38} ry={30} fill={isP1 ? '#f0d9b5' : '#5a3a1a'} />
      <ellipse cx={50} cy={50} rx={27} ry={21} fill={isP1 ? '#dbb98a' : '#4a2a10'} />
      {isK && <text x={50} y={56} textAnchor="middle" dominantBaseline="central" fontSize={28} fill={isP1 ? '#8B6914' : '#FFD700'} fontWeight="bold">♛</text>}
    </svg>
  );
}

function FlatMini({ isP1, isK }: { isP1: boolean; isK: boolean }) {
  return (
    <svg width="32" height="32" viewBox="0 0 100 100">
      <circle cx={50} cy={50} r={36} fill={isP1 ? '#f0d9b5' : '#3a2010'} />
      <circle cx={50} cy={50} r={36} fill="none" stroke={isP1 ? '#b58863' : '#1a0a00'} strokeWidth={3} />
      <circle cx={50} cy={50} r={24} fill="none" stroke={isP1 ? 'rgba(181,136,99,0.5)' : 'rgba(90,58,26,0.5)'} strokeWidth={2} />
      {isK && <text x={50} y={54} textAnchor="middle" dominantBaseline="central" fontSize={26} fill={isP1 ? '#8B6914' : '#FFD700'} fontWeight="bold">♛</text>}
    </svg>
  );
}

function GlassMini({ isP1, isK }: { isP1: boolean; isK: boolean }) {
  const gid = `mg${isP1 ? '1' : '2'}`;
  return (
    <svg width="32" height="32" viewBox="0 0 100 100">
      <defs>
        <radialGradient id={gid} cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor={isP1 ? 'rgba(255,255,255,0.5)' : 'rgba(180,160,220,0.35)'} />
          <stop offset="100%" stopColor={isP1 ? 'rgba(240,217,181,0.7)' : 'rgba(90,58,26,0.75)'} />
        </radialGradient>
      </defs>
      <circle cx={50} cy={50} r={36} fill={`url(#${gid})`} />
      <path d="M 30 35 A 28 22 0 0 1 70 35" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth={3} strokeLinecap="round" />
      {isK && <text x={50} y={54} textAnchor="middle" dominantBaseline="central" fontSize={26} fill={isP1 ? 'rgba(139,105,20,0.9)' : 'rgba(255,215,0,0.9)'} fontWeight="bold">♛</text>}
    </svg>
  );
}

function PiecePreview({ themeId }: { themeId: string }) {
  const P1 = PieceType.PLAYER1;
  const K1 = PieceType.KING1;
  const P2 = PieceType.PLAYER2;
  const isP1 = (t: PieceType) => t === P1 || t === K1;
  const isK = (t: PieceType) => t === K1 || t === PieceType.KING2;
  const renderMini = (t: PieceType) => {
    const p = isP1(t), k = isK(t);
    switch (themeId) {
      case 'modern-flat': return <FlatMini isP1={p} isK={k} />;
      case 'glass-crystal': return <GlassMini isP1={p} isK={k} />;
      default: return <WoodenMini isP1={p} isK={k} />;
    }
  };
  return (
    <div className="flex items-center gap-1">
      {renderMini(P1)}{renderMini(K1)}{renderMini(P2)}{renderMini(PieceType.KING2)}
    </div>
  );
}

export default function ThemeStore() {
  const { effectiveTheme, settings, setBoardTheme, setPieceTheme, user } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const isPremium = user?.isPremium || false;
  const currentBoardTheme = settings.boardThemeId;
  const currentPieceTheme = settings.pieceThemeId;

  return (
    <div className="space-y-6">
      <motion.div className="text-center" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-xl font-bold" style={{ color: isDark ? '#fff' : '#1a1614' }}>🎨 Theme Store</h1>
        <p className="text-xs mt-1" style={{ color: '#8a8580' }}>Customize your board and pieces</p>
      </motion.div>

      {!isPremium && (
        <motion.div className="rounded-xl p-4 text-center" style={{ background: 'linear-gradient(135deg, rgba(255,215,0,0.1), rgba(255,140,0,0.1))', border: '1px solid rgba(255,215,0,0.2)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
          <div className="text-lg mb-1">✨ Premium</div>
          <p className="text-xs" style={{ color: '#8a8580' }}>Unlock all themes, exclusive effects, and more.</p>
          <p className="text-[10px] mt-1" style={{ color: '#8a8580' }}>Enable Premium in Settings for demo access.</p>
        </motion.div>
      )}

      {/* Board Themes */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider px-1 mb-3" style={{ color: '#8a8580' }}>Board Themes</h2>
        <div className="grid grid-cols-2 gap-3">
          {BOARD_THEMES.map((theme, idx) => {
            const active = currentBoardTheme === theme.id;
            const locked = !canUseTheme(theme, isPremium);
            return (
              <motion.button key={theme.id} className="rounded-xl p-3 text-left transition-all card-hover relative overflow-hidden"
                style={{
                  background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.9)',
                  border: `2px solid ${active ? '#81b64c' : (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)')}`,
                }}
                initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * idx }}
                onClick={() => !locked && setBoardTheme(theme.id)}
                whileHover={!locked ? { y: -2 } : {}} whileTap={!locked ? { scale: 0.98 } : {}}>
                {/* Board Preview */}
                <div className="w-full h-16 rounded-lg mb-2 overflow-hidden" style={{ background: theme.previewGradient, backgroundSize: '40px 40px' }} />
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold" style={{ color: isDark ? '#ddd' : '#222' }}>{theme.name}</span>
                  {active && <span className="text-xs font-bold" style={{ color: '#81b64c' }}>✓</span>}
                  {locked && <span className="text-xs">🔒</span>}
                </div>
                {!theme.isPremium && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(129,182,76,0.1)', color: '#81b64c' }}>FREE</span>}
                {theme.isPremium && !locked && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded premium-badge">PRO</span>}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Piece Themes */}
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wider px-1 mb-3" style={{ color: '#8a8580' }}>Piece Themes</h2>
        <div className="grid grid-cols-1 gap-3">
          {PIECE_THEMES.map((theme, idx) => {
            const active = currentPieceTheme === theme.id;
            const locked = !canUseTheme(theme, isPremium);
            return (
              <motion.button key={theme.id} className="rounded-xl p-4 text-left transition-all card-hover flex items-center gap-4"
                style={{
                  background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.9)',
                  border: `2px solid ${active ? '#81b64c' : (isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)')}`,
                }}
                initial={{ opacity: 0, x: -15 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.05 * idx }}
                onClick={() => !locked && setPieceTheme(theme.id)}
                whileHover={!locked ? { y: -1 } : {}} whileTap={!locked ? { scale: 0.98 } : {}}>
                <div className="shrink-0"><PiecePreview themeId={theme.id} /></div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold" style={{ color: isDark ? '#ddd' : '#222' }}>{theme.name}</span>
                    {active && <span className="text-xs font-bold" style={{ color: '#81b64c' }}>✓ Active</span>}
                    {locked && <span className="text-xs">🔒</span>}
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: '#8a8580' }}>
                    {theme.style === 'wooden' ? 'Traditional 3D wooden pieces with shadows' : theme.style === 'flat' ? 'Clean modern flat design' : 'Crystal glass with transparency effects'}
                  </div>
                </div>
                {!theme.isPremium && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0" style={{ background: 'rgba(129,182,76,0.1)', color: '#81b64c' }}>FREE</span>}
                {theme.isPremium && !locked && <span className="text-[9px] font-bold px-1.5 py-0.5 rounded premium-badge shrink-0">PRO</span>}
              </motion.button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
