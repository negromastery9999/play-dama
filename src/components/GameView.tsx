import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Board from './Board';
import { useAppStore } from '../store';
import { GameMode, Player, GameStatus, GameVariant, getRatingTier, getRatingTierColor, getRatingTierLabel } from '../game/types';

function PlayerPanel({ info, isCurrent, captured }: { info: { username: string; avatar: string; rating: number; country: string }; isCurrent: boolean; captured: number }) {
  const { effectiveTheme } = useAppStore();
  const isDark = effectiveTheme === 'dark';
  const tier = getRatingTier(info.rating);
  return (
    <motion.div className="flex items-center gap-3 px-3 py-2 rounded-xl" layout
      style={{ background: isCurrent ? (isDark ? 'rgba(129,182,76,0.1)' : 'rgba(129,182,76,0.08)') : (isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)'), border: `1px solid ${isCurrent ? 'rgba(129,182,76,0.3)' : (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)')}` }}>
      <div className="relative">
        <img src={info.avatar} alt="" className="w-9 h-9 rounded-full" style={{ border: `2px solid ${isCurrent ? '#81b64c' : 'transparent'}` }}
          onError={e => { (e.target as HTMLImageElement).src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect fill="#81b64c" width="40" height="40"/><text x="20" y="25" text-anchor="middle" fill="white" font-size="16">${info.username[0]}</text></svg>`)}`; }} />
        {isCurrent && <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-green-500 border-2" style={{ borderColor: isDark ? '#252220' : '#fff' }} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-semibold truncate" style={{ color: isDark ? '#fff' : '#1a1614' }}>{info.username}</span>
          <span className="text-[9px] px-1.5 py-0.5 rounded font-bold" style={{ backgroundColor: getRatingTierColor(tier) + '18', color: getRatingTierColor(tier) }}>{getRatingTierLabel(tier)}</span>
        </div>
        <div className="flex items-center gap-2 text-xs" style={{ color: '#8a8580' }}>
          <span className="font-medium" style={{ color: getRatingTierColor(tier) }}>{info.rating}</span>
          {captured > 0 && <span className="text-red-400 text-xs">+{captured}</span>}
        </div>
      </div>
    </motion.div>
  );
}

function Confetti() {
  const colors = ['#81b64c', '#ffd700', '#ff6b6b', '#3b82f6', '#f59e0b', '#a855f7'];
  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {Array.from({ length: 30 }).map((_, i) => (
        <div key={i} className="confetti-piece" style={{
          left: `${Math.random() * 100}%`,
          backgroundColor: colors[i % colors.length],
          animationDelay: `${Math.random() * 2}s`,
          animationDuration: `${2 + Math.random() * 2}s`,
          borderRadius: Math.random() > 0.5 ? '50%' : '0',
          width: `${6 + Math.random() * 8}px`,
          height: `${6 + Math.random() * 8}px`,
        }} />
      ))}
    </div>
  );
}

function GameResultOverlay() {
  const { gameResult, clearGameResult, currentGame, effectiveTheme } = useAppStore();
  if (!gameResult) return null;
  const isDark = effectiveTheme === 'dark';
  const cfg = { win: { emoji: '🏆', title: 'Victory!', color: '#81b64c' }, loss: { emoji: '😔', title: 'Defeat', color: '#ef4444' }, draw: { emoji: '🤝', title: 'Draw', color: '#f59e0b' } }[gameResult.result];
  return (
    <>
      {gameResult.result === 'win' && <Confetti />}
      <motion.div className="fixed inset-0 z-40 flex items-center justify-center" style={{ backgroundColor: 'rgba(0,0,0,0.75)' }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <motion.div className="text-center p-8 rounded-2xl max-w-sm mx-4" style={{ backgroundColor: isDark ? '#252220' : '#fff', boxShadow: `0 0 60px ${cfg.color}22`, border: `1px solid ${cfg.color}33` }}
          initial={{ scale: 0.7, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 300, damping: 25 }}>
          <motion.div className="text-6xl mb-4" initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring' }}>{cfg.emoji}</motion.div>
          <h2 className="text-2xl font-bold mb-2" style={{ color: cfg.color }}>{cfg.title}</h2>
          {gameResult.ratingChange !== 0 && currentGame?.mode === GameMode.RANKED && (
            <motion.div className="text-xl font-bold mb-3 rating-pop" style={{ color: gameResult.ratingChange > 0 ? '#81b64c' : '#ef4444' }}>
              {gameResult.ratingChange > 0 ? '+' : ''}{gameResult.ratingChange} rating
            </motion.div>
          )}
          <div className="text-sm mb-6" style={{ color: '#8a8580' }}>
            {currentGame?.state.variant === GameVariant.REVERSE ? 'Reverse ' : ''}Dama · {currentGame?.state.moveCount || 0} moves
          </div>
          <div className="flex gap-3 justify-center">
            <button className="btn-primary px-6 py-2.5 rounded-xl font-semibold text-white" onClick={() => { clearGameResult(); useAppStore.getState().setCurrentPage(Page.DASHBOARD); }}>Home</button>
            <button className="px-6 py-2.5 rounded-xl font-semibold border" style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)', color: isDark ? '#fff' : '#1a1614' }}
              onClick={() => { const mode = currentGame?.mode; const diff = useAppStore.getState().botDifficulty; const variant = currentGame?.variant || GameVariant.CLASSIC; clearGameResult(); useAppStore.getState().setGameVariant(variant); if (mode === GameMode.BOT) useAppStore.getState().createBotGame(diff); else if (mode === GameMode.RANKED) useAppStore.getState().createRankedGame(); else useAppStore.getState().createNormalGame(); }}>
              Play Again
            </button>
          </div>
        </motion.div>
      </motion.div>
    </>
  );
}

function MoveHistory() {
  const { currentGame, effectiveTheme } = useAppStore();
  if (!currentGame) return null;
  const moves = currentGame.state.moves;
  const isDark = effectiveTheme === 'dark';
  const pairs: { n: number; w: string; b?: string }[] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push({ n: Math.floor(i / 2) + 1, w: fmtMove(moves[i]), b: moves[i + 1] ? fmtMove(moves[i + 1]) : undefined });
  }
  return (
    <div className="rounded-xl overflow-hidden" style={{ background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'}` }}>
      <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider" style={{ color: '#8a8580', borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}` }}>Moves</div>
      <div className="max-h-32 overflow-y-auto">
        {pairs.map(p => (
          <div key={p.n} className="flex text-[11px] px-2.5 py-0.5 font-mono" style={{ color: isDark ? '#aaa' : '#444' }}>
            <span className="w-6 text-right mr-2" style={{ color: '#666' }}>{p.n}.</span>
            <span className="w-16">{p.w}</span>
            <span className="w-16" style={{ color: '#888' }}>{p.b}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function fmtMove(m: { from: { row: number; col: number }; to: { row: number; col: number }; captures: unknown[]; isPromotion: boolean }): string {
  const f = String.fromCharCode(97 + m.from.col) + (8 - m.from.row);
  const t = String.fromCharCode(97 + m.to.col) + (8 - m.to.row);
  return `${f}${m.captures.length > 0 ? 'x' : '-'}${t}${m.isPromotion ? '=K' : ''}`;
}

import { Page } from '../game/types';

export default function GameView() {
  const { currentGame, isBotThinking, effectiveTheme, resign, offerDraw, flipBoard } = useAppStore();
  const [confirmResign, setConfirmResign] = useState(false);
  const isDark = effectiveTheme === 'dark';
  if (!currentGame) return null;
  const g = currentGame;
  const s = g.state;
  const playing = s.status === GameStatus.PLAYING;

  return (
    <div className="flex flex-col items-center w-full max-w-lg mx-auto gap-2">
      <PlayerPanel info={g.player2} isCurrent={s.currentPlayer === Player.TWO} captured={s.capturedByPlayer2} />
      <AnimatePresence>{isBotThinking && (
        <motion.div className="flex items-center gap-2 text-xs py-1" style={{ color: '#8a8580' }} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
          <div className="flex gap-1">{[0, 150, 300].map(d => <div key={d} className="w-1.5 h-1.5 rounded-full bg-green-500 animate-bounce" style={{ animationDelay: `${d}ms` }} />)}</div>
          <span>Opponent is thinking...</span>
        </motion.div>
      )}</AnimatePresence>
      <Board />
      <PlayerPanel info={g.player1} isCurrent={s.currentPlayer === Player.ONE} captured={s.capturedByPlayer1} />
      <div className="w-full"><MoveHistory /></div>
      {playing && (
        <div className="flex gap-2 w-full mt-1">
          {!confirmResign ? (
            <>
              <button className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }} onClick={() => setConfirmResign(true)}>Resign</button>
              <button className="flex-1 py-2 px-3 rounded-lg text-xs font-semibold transition-all" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.2)' }} onClick={offerDraw}>Draw</button>
              <button className="py-2 px-3 rounded-lg text-xs font-semibold transition-all" style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', color: isDark ? '#aaa' : '#555', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'}` }} onClick={flipBoard}>🔄</button>
            </>
          ) : (
            <div className="flex gap-2 w-full">
              <button className="flex-1 py-2 px-3 rounded-lg text-xs font-bold bg-red-600 text-white" onClick={() => { resign(); setConfirmResign(false); }}>Confirm</button>
              <button className="flex-1 py-2 px-3 rounded-lg text-xs font-medium" style={{ background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)', color: isDark ? '#ccc' : '#333' }} onClick={() => setConfirmResign(false)}>Cancel</button>
            </div>
          )}
        </div>
      )}
      <GameResultOverlay />
    </div>
  );
}
