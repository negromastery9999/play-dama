import { useAppStore } from '../store';
import { ThemeMode, AppSettings } from '../game/types';
import { BOARD_THEMES, PIECE_THEMES, canUseTheme } from '../themes';

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const { effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  return (
    <div className="flex items-center justify-between py-2.5">
      <span className="text-sm" style={{ color: isDark ? '#ccc' : '#333' }}>{label}</span>
      <button className="w-11 h-6 rounded-full relative transition-colors duration-200" style={{ backgroundColor: value ? '#81b64c' : (isDark ? '#3a3632' : '#d0d0d0') }} onClick={() => onChange(!value)}>
        <div className="w-5 h-5 rounded-full bg-white shadow-sm absolute top-0.5 transition-transform duration-200" style={{ transform: value ? 'translateX(22px)' : 'translateX(2px)' }} />
      </button>
    </div>
  );
}

function ThemeSelector() {
  const { settings, setTheme, effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const themes = [
    { mode: ThemeMode.LIGHT, icon: '☀️', label: 'Light' },
    { mode: ThemeMode.DARK, icon: '🌙', label: 'Dark' },
    { mode: ThemeMode.AUTO, icon: '💻', label: 'Auto' },
  ];
  return (
    <div className="flex gap-2">
      {themes.map(t => (
        <button key={t.mode} className="flex-1 flex flex-col items-center gap-1 py-3 rounded-lg transition-all"
          style={{ backgroundColor: settings.theme === t.mode ? 'rgba(129,182,76,0.12)' : (isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'), border: `1px solid ${settings.theme === t.mode ? 'rgba(129,182,76,0.3)' : (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)')}` }}
          onClick={() => setTheme(t.mode)}>
          <span className="text-xl">{t.icon}</span>
          <span className="text-xs font-medium" style={{ color: settings.theme === t.mode ? '#81b64c' : '#8a8580' }}>{t.label}</span>
        </button>
      ))}
    </div>
  );
}

function VolumeSlider({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const { effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  return (
    <div className="flex items-center gap-3 py-2">
      <span className="text-sm" style={{ color: isDark ? '#666' : '#999' }}>🔇</span>
      <input type="range" min="0" max="1" step="0.1" value={value} onChange={e => onChange(parseFloat(e.target.value))}
        className="flex-1 h-1.5 rounded-full appearance-none cursor-pointer" style={{ background: `linear-gradient(to right, #81b64c ${value * 100}%, ${isDark ? '#3a3632' : '#d0d0d0'} ${value * 100}%)` }} />
      <span className="text-sm" style={{ color: isDark ? '#666' : '#999' }}>🔊</span>
      <span className="text-xs font-medium w-8 text-right" style={{ color: isDark ? '#ccc' : '#333' }}>{Math.round(value * 100)}%</span>
    </div>
  );
}

export default function Settings() {
  const { settings, updateSettings, user, updateUsername, effectiveTheme, togglePremium, setBoardTheme, setPieceTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const isPremium = user?.isPremium || false;

  const update = (partial: Partial<AppSettings>) => updateSettings({ ...settings, ...partial });
  const updateSound = (s: Partial<typeof settings.sound>) => updateSettings({ ...settings, sound: { ...settings.sound, ...s } });

  const sectionStyle = { background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.8)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}` };

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold" style={{ color: isDark ? '#fff' : '#1a1614' }}>⚙️ Settings</h1>

      {/* Profile */}
      <div className="rounded-xl p-4" style={sectionStyle}>
        <h3 className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: '#8a8580' }}>Profile</h3>
        <div className="flex items-center gap-3">
          <img src={user?.avatar || ''} alt="" className="w-12 h-12 rounded-full"
            onError={e => { (e.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect fill="#81b64c" width="40" height="40"/><text x="20" y="25" text-anchor="middle" fill="white" font-size="16">D</text></svg>`)}`; }} />
          <div className="flex-1">
            <label className="text-[10px] font-medium" style={{ color: '#8a8580' }}>Username</label>
            <input type="text" value={user?.username || ''} onChange={e => updateUsername(e.target.value)}
              className="w-full px-3 py-1.5 rounded-lg text-sm font-medium" style={{ background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.03)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}`, color: isDark ? '#fff' : '#1a1614', outline: 'none' }} />
          </div>
        </div>
      </div>

      {/* Appearance */}
      <div className="rounded-xl p-4" style={sectionStyle}>
        <h3 className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: '#8a8580' }}>Appearance</h3>
        <ThemeSelector />
      </div>

      {/* Board Theme Quick Select */}
      <div className="rounded-xl p-4" style={sectionStyle}>
        <h3 className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: '#8a8580' }}>Board Theme</h3>
        <div className="grid grid-cols-4 gap-2">
          {BOARD_THEMES.slice(0, 8).map(t => {
            const active = settings.boardThemeId === t.id;
            const locked = !canUseTheme(t, isPremium);
            return (
              <button key={t.id} className="rounded-lg p-1.5 text-center transition-all"
                style={{ background: active ? 'rgba(129,182,76,0.12)' : 'transparent', border: `1px solid ${active ? 'rgba(129,182,76,0.3)' : 'transparent'}` }}
                onClick={() => !locked && setBoardTheme(t.id)}>
                <div className="w-full h-6 rounded" style={{ background: t.previewGradient, backgroundSize: '12px 12px' }} />
                <div className="text-[9px] font-medium mt-1 truncate" style={{ color: active ? '#81b64c' : '#8a8580' }}>{t.name}{locked && ' 🔒'}</div>
              </button>
            );
          })}
        </div>
        <p className="text-[10px] mt-2" style={{ color: '#8a8580' }}>See all themes in the Theme Store</p>
      </div>

      {/* Piece Theme */}
      <div className="rounded-xl p-4" style={sectionStyle}>
        <h3 className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: '#8a8580' }}>Piece Theme</h3>
        <div className="flex gap-2">
          {PIECE_THEMES.map(t => {
            const active = settings.pieceThemeId === t.id;
            return (
              <button key={t.id} className="flex-1 py-2.5 px-2 rounded-lg text-center transition-all"
                style={{ background: active ? 'rgba(129,182,76,0.12)' : 'transparent', border: `1px solid ${active ? 'rgba(129,182,76,0.3)' : 'transparent'}` }}
                onClick={() => setPieceTheme(t.id)}>
                <div className="text-[10px] font-medium" style={{ color: active ? '#81b64c' : '#8a8580' }}>{t.name}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Highlight Style */}
      <div className="rounded-xl p-4" style={sectionStyle}>
        <h3 className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: '#8a8580' }}>Move Highlights</h3>
        <div className="flex gap-2">
          {(['dot', 'ring', 'glow'] as const).map(s => (
            <button key={s} className="flex-1 py-2 px-3 rounded-lg text-xs font-medium transition-all capitalize"
              style={{ background: settings.highlightStyle === s ? 'rgba(129,182,76,0.12)' : 'transparent', color: settings.highlightStyle === s ? '#81b64c' : '#8a8580', border: `1px solid ${settings.highlightStyle === s ? 'rgba(129,182,76,0.3)' : 'transparent'}` }}
              onClick={() => update({ highlightStyle: s })}>{s}</button>
          ))}
        </div>
      </div>

      {/* Animation */}
      <div className="rounded-xl p-4" style={sectionStyle}>
        <h3 className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: '#8a8580' }}>Animation</h3>
        <div className="mb-3">
          <label className="text-xs" style={{ color: '#8a8580' }}>Speed</label>
          <input type="range" min="50" max="500" step="50" value={settings.moveAnimationSpeed} onChange={e => update({ moveAnimationSpeed: parseInt(e.target.value) })}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer mt-1" style={{ background: `linear-gradient(to right, #81b64c ${(settings.moveAnimationSpeed - 50) / 4.5}%, ${isDark ? '#3a3632' : '#d0d0d0'} ${(settings.moveAnimationSpeed - 50) / 4.5}%)` }} />
        </div>
        <div className="flex gap-2 mb-2">
          {(['low', 'medium', 'high'] as const).map(q => (
            <button key={q} className="flex-1 py-1.5 rounded-lg text-xs font-medium capitalize transition-all"
              style={{ background: settings.animationQuality === q ? 'rgba(129,182,76,0.12)' : 'transparent', color: settings.animationQuality === q ? '#81b64c' : '#8a8580', border: `1px solid ${settings.animationQuality === q ? 'rgba(129,182,76,0.3)' : 'transparent'}` }}
              onClick={() => update({ animationQuality: q })}>{q}</button>
          ))}
        </div>
        <Toggle label="Animations" value={settings.animationsEnabled} onChange={v => update({ animationsEnabled: v })} />
        <Toggle label="Show Legal Moves" value={settings.showLegalMoves} onChange={v => update({ showLegalMoves: v })} />
        <Toggle label="Show Last Move" value={settings.showLastMove} onChange={v => update({ showLastMove: v })} />
      </div>

      {/* Sound */}
      <div className="rounded-xl p-4" style={sectionStyle}>
        <h3 className="text-[10px] font-bold uppercase tracking-wider mb-3" style={{ color: '#8a8580' }}>Sound</h3>
        <VolumeSlider value={settings.sound.volume} onChange={v => updateSound({ volume: v })} />
        <div style={{ borderTop: `1px solid ${isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)'}` }}>
          <Toggle label="Move Sounds" value={settings.sound.moveSound} onChange={v => updateSound({ moveSound: v })} />
          <Toggle label="Capture Sounds" value={settings.sound.captureSound} onChange={v => updateSound({ captureSound: v })} />
          <Toggle label="Victory/Defeat" value={settings.sound.victorySound && settings.sound.defeatSound} onChange={v => updateSound({ victorySound: v, defeatSound: v })} />
          <Toggle label="Notifications" value={settings.sound.notificationSound} onChange={v => updateSound({ notificationSound: v })} />
        </div>
      </div>

      {/* Premium (Demo Toggle) */}
      <div className="rounded-xl p-4" style={{ ...sectionStyle, background: isPremium ? 'linear-gradient(135deg, rgba(255,215,0,0.08), rgba(255,140,0,0.08))' : sectionStyle.background }}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-2" style={{ color: isDark ? '#fff' : '#1a1614' }}>
              ✨ Premium {isPremium && <span className="premium-badge text-[9px] px-1.5 py-0.5 rounded">ACTIVE</span>}
            </h3>
            <p className="text-[10px] mt-0.5" style={{ color: '#8a8580' }}>Unlock all themes, exclusive effects, and more</p>
          </div>
          <button className="px-4 py-1.5 rounded-lg text-xs font-semibold transition-all" style={{ background: isPremium ? 'rgba(239,68,68,0.1)' : 'linear-gradient(135deg, #ffd700, #ff8c00)', color: isPremium ? '#ef4444' : '#1a1614' }} onClick={togglePremium}>
            {isPremium ? 'Disable' : 'Enable'}
          </button>
        </div>
      </div>

      {/* About */}
      <div className="rounded-xl p-4 text-center" style={sectionStyle}>
        <div className="text-base font-bold" style={{ color: isDark ? '#fff' : '#1a1614' }}>Dama<span style={{ color: '#81b64c' }}>.com</span></div>
        <p className="text-[10px] mt-1" style={{ color: '#8a8580' }}>v2.0.0 · Filipino Dama Online Platform · Flying Kings · Reverse Dama</p>
      </div>
    </div>
  );
}
