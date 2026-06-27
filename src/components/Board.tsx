import { useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { PieceType, Move, Player, posEqual, GameVariant } from '../game/types';
import { useAppStore } from '../store';
import { getBoardTheme } from '../themes';

const BS = 8;

function WoodenPiece({ type, size, isSelected }: { type: PieceType; size: number; isSelected: boolean }) {
  const isK = type === PieceType.KING1 || type === PieceType.KING2;
  const isP1 = type === PieceType.PLAYER1 || type === PieceType.KING1;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <ellipse cx={52} cy={58} rx={38} ry={30} fill="rgba(0,0,0,0.25)" />
      <ellipse cx={50} cy={56} rx={38} ry={30} fill={isP1 ? '#a0704a' : '#1a0a00'} />
      <ellipse cx={50} cy={50} rx={38} ry={30} fill={isP1 ? '#f0d9b5' : '#5a3a1a'} />
      <ellipse cx={50} cy={50} rx={27} ry={21} fill={isP1 ? '#dbb98a' : '#4a2a10'} />
      <ellipse cx={42} cy={44} rx={13} ry={8} fill={isP1 ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)'} />
      {isK && <text x={50} y={56} textAnchor="middle" dominantBaseline="central" fontSize={32} fill={isP1 ? '#8B6914' : '#FFD700'} fontWeight="bold">♛</text>}
      {isSelected && <ellipse cx={50} cy={50} rx={40} ry={32} fill="none" stroke="rgba(255,255,0,0.6)" strokeWidth={4} />}
    </svg>
  );
}

function FlatPiece({ type, size, isSelected }: { type: PieceType; size: number; isSelected: boolean }) {
  const isK = type === PieceType.KING1 || type === PieceType.KING2;
  const isP1 = type === PieceType.PLAYER1 || type === PieceType.KING1;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <circle cx={51} cy={53} r={36} fill="rgba(0,0,0,0.12)" />
      <circle cx={50} cy={50} r={36} fill={isP1 ? '#f0d9b5' : '#3a2010'} />
      <circle cx={50} cy={50} r={36} fill="none" stroke={isP1 ? '#b58863' : '#1a0a00'} strokeWidth={3} />
      <circle cx={50} cy={50} r={24} fill="none" stroke={isP1 ? 'rgba(181,136,99,0.5)' : 'rgba(90,58,26,0.5)'} strokeWidth={2} />
      {isK && <text x={50} y={54} textAnchor="middle" dominantBaseline="central" fontSize={30} fill={isP1 ? '#8B6914' : '#FFD700'} fontWeight="bold">♛</text>}
      {isSelected && <circle cx={50} cy={50} r={39} fill="none" stroke="rgba(255,255,0,0.7)" strokeWidth={3} />}
    </svg>
  );
}

function GlassPiece({ type, size, isSelected }: { type: PieceType; size: number; isSelected: boolean }) {
  const isK = type === PieceType.KING1 || type === PieceType.KING2;
  const isP1 = type === PieceType.PLAYER1 || type === PieceType.KING1;
  const gid = `g${isP1 ? '1' : '2'}${type}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <radialGradient id={gid} cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor={isP1 ? 'rgba(255,255,255,0.5)' : 'rgba(180,160,220,0.35)'} />
          <stop offset="50%" stopColor={isP1 ? 'rgba(240,217,181,0.7)' : 'rgba(90,58,26,0.75)'} />
          <stop offset="100%" stopColor={isP1 ? 'rgba(200,170,130,0.6)' : 'rgba(50,30,10,0.7)'} />
        </radialGradient>
      </defs>
      {isSelected && <circle cx={50} cy={50} r={42} fill="none" stroke="rgba(255,255,0,0.5)" strokeWidth={3} />}
      <circle cx={50} cy={50} r={38} fill="none" stroke={isP1 ? 'rgba(240,217,181,0.25)' : 'rgba(90,58,26,0.25)'} strokeWidth={3} />
      <circle cx={50} cy={50} r={36} fill={`url(#${gid})`} />
      <path d="M 30 35 A 28 22 0 0 1 70 35" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth={3} strokeLinecap="round" />
      <ellipse cx={42} cy={40} rx={10} ry={6} fill="rgba(255,255,255,0.15)" />
      {isK && <text x={50} y={54} textAnchor="middle" dominantBaseline="central" fontSize={30} fill={isP1 ? 'rgba(139,105,20,0.9)' : 'rgba(255,215,0,0.9)'} fontWeight="bold">♛</text>}
    </svg>
  );
}

function renderPiece(themeId: string, type: PieceType, size: number, isSelected: boolean) {
  const p = { type, size: size * 0.92, isSelected };
  switch (themeId) {
    case 'modern-flat': return <FlatPiece {...p} />;
    case 'glass-crystal': return <GlassPiece {...p} />;
    default: return <WoodenPiece {...p} />;
  }
}

function MoveIndicator({ type, style, color, size }: { type: 'move' | 'capture'; style: string; color: string; size: number }) {
  if (type === 'capture') {
    return (
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 2 }}>
        <div className="absolute top-1 left-1 w-3 h-3 border-t-2 border-l-2 rounded-tl" style={{ borderColor: color }} />
        <div className="absolute top-1 right-1 w-3 h-3 border-t-2 border-r-2 rounded-tr" style={{ borderColor: color }} />
        <div className="absolute bottom-1 left-1 w-3 h-3 border-b-2 border-l-2 rounded-bl" style={{ borderColor: color }} />
        <div className="absolute bottom-1 right-1 w-3 h-3 border-b-2 border-r-2 rounded-br" style={{ borderColor: color }} />
      </div>
    );
  }
  if (style === 'ring') {
    return (
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 2 }}>
        <div className="rounded-full border-2" style={{ width: size * 0.5, height: size * 0.5, borderColor: color }} />
      </div>
    );
  }
  if (style === 'glow') {
    return <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 2, boxShadow: `inset 0 0 12px ${color}` }} />;
  }
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none" style={{ zIndex: 2 }}>
      <div className="rounded-full" style={{ width: size * 0.28, height: size * 0.28, backgroundColor: color }} />
    </div>
  );
}

export default function Board() {
  const { currentGame, selectedPiece, validMoves, effectiveTheme, settings, selectPiece, isBotThinking } = useAppStore();
  const flipped = settings.boardFlipped;
  const bt = getBoardTheme(settings.boardThemeId);
  const ptId = settings.pieceThemeId;
  const hs = settings.highlightStyle;
  const animOn = settings.animationsEnabled && settings.animationQuality !== 'low';
  const animSpd = settings.moveAnimationSpeed / 1000;
  const board = currentGame?.state.board;
  const lastMove = currentGame?.state.lastMove;
  const curPlayer = currentGame?.state.currentPlayer;
  const variant = currentGame?.state.variant;

  const cellSize = useMemo(() => {
    if (typeof window === 'undefined') return 60;
    const m = window.innerWidth < 640;
    const d = Math.min(window.innerWidth - (m ? 24 : 48), window.innerHeight - (m ? 220 : 300));
    return Math.max(38, Math.min(68, Math.floor(d / BS)));
  }, []);

  const isSel = useCallback((r: number, c: number) => selectedPiece !== null && selectedPiece.row === r && selectedPiece.col === c, [selectedPiece]);
  const moveAt = useCallback((r: number, c: number): Move | undefined => validMoves.find(m => m.to.row === r && m.to.col === c), [validMoves]);
  const isLast = useCallback((r: number, c: number) => {
    if (!lastMove) return false;
    return posEqual({ row: r, col: c }, lastMove.from) || posEqual({ row: r, col: c }, lastMove.to);
  }, [lastMove]);
  const isCap = useCallback((r: number, c: number) => {
    if (!lastMove || lastMove.captures.length === 0) return false;
    return lastMove.captures.some(cp => cp.row === r && cp.col === c);
  }, [lastMove]);

  const sqColor = (r: number, c: number) => {
    const lt = (r + c) % 2 === 0;
    if (isSel(r, c)) return bt.selectedSquare;
    if (isLast(r, c)) return lt ? bt.lastMoveLight : bt.lastMoveDark;
    return lt ? bt.lightSquare : bt.darkSquare;
  };

  const click = (r: number, c: number) => {
    if (!currentGame || currentGame.state.status !== 'playing' || isBotThinking || curPlayer !== Player.ONE) return;
    selectPiece({ row: r, col: c });
  };

  if (!board) return null;
  const rows = flipped ? [...Array(BS)].map((_, i) => BS - 1 - i) : [...Array(BS)].map((_, i) => i);
  const cols = flipped ? [...Array(BS)].map((_, i) => BS - 1 - i) : [...Array(BS)].map((_, i) => i);

  return (
    <div className="relative select-none" style={{ touchAction: 'manipulation' }}>
      <div className="flex" style={{ paddingLeft: cellSize * 0.3 }}>
        {cols.map(col => (
          <div key={col} className="flex items-center justify-center text-[10px] font-semibold"
            style={{ width: cellSize, height: cellSize * 0.3, color: effectiveTheme === 'dark' ? '#555' : '#999' }}>
            {String.fromCharCode(97 + col)}
          </div>
        ))}
      </div>
      <div className="flex">
        <div className="flex flex-col" style={{ width: cellSize * 0.3 }}>
          {rows.map(row => (
            <div key={row} className="flex items-center justify-center text-[10px] font-semibold"
              style={{ height: cellSize, color: effectiveTheme === 'dark' ? '#555' : '#999' }}>
              {BS - row}
            </div>
          ))}
        </div>
        <div style={{
          display: 'grid', gridTemplateColumns: `repeat(${BS}, ${cellSize}px)`, gridTemplateRows: `repeat(${BS}, ${cellSize}px)`,
          border: `3px solid ${bt.borderColor}`, borderRadius: 6, overflow: 'hidden',
          boxShadow: '0 8px 32px rgba(0,0,0,0.35), 0 2px 8px rgba(0,0,0,0.2)',
        }}>
          {rows.map(row => cols.map(col => {
            const piece = board[row][col];
            const mt = moveAt(row, col);
            const dk = (row + col) % 2 === 1;
            const wc = isCap(row, col);
            return (
              <div key={`${row}-${col}`} className="relative cursor-pointer transition-colors duration-100"
                style={{ width: cellSize, height: cellSize, backgroundColor: sqColor(row, col) }}
                onClick={() => click(row, col)}>
                {dk && row === (flipped ? 0 : BS - 1) && <span className="absolute top-0.5 left-0.5 text-[8px] font-bold" style={{ color: bt.lightSquare, opacity: 0.6 }}>{String.fromCharCode(97 + col)}</span>}
                {dk && col === (flipped ? BS - 1 : 0) && <span className="absolute bottom-0.5 right-0.5 text-[8px] font-bold" style={{ color: bt.lightSquare, opacity: 0.6 }}>{BS - row}</span>}
                {wc && animOn && <motion.div className="absolute inset-0 rounded-sm" style={{ backgroundColor: 'rgba(255,50,50,0.3)', zIndex: 1 }} initial={{ opacity: 0.8, scale: 1.1 }} animate={{ opacity: 0, scale: 0.8 }} transition={{ duration: 0.4 }} />}
                {mt && settings.showLegalMoves && <MoveIndicator type={mt.captures.length > 0 ? 'capture' : 'move'} style={hs} color={mt.captures.length > 0 ? bt.captureColor : bt.validMoveColor} size={cellSize} />}
                {piece !== PieceType.EMPTY && (
                  <motion.div key={`p-${row}-${col}`} className="absolute inset-0 flex items-center justify-center" style={{ zIndex: 3 }}
                    initial={animOn ? { scale: 0.85, opacity: 0.6 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ duration: animSpd, ease: 'easeOut' }}>
                    {renderPiece(ptId, piece, cellSize, isSel(row, col))}
                  </motion.div>
                )}
                {lastMove?.isPromotion && isLast(row, col) && animOn && (
                  <motion.div className="absolute inset-0 rounded-sm pointer-events-none" style={{ zIndex: 4, boxShadow: 'inset 0 0 20px rgba(255,215,0,0.5)' }} initial={{ opacity: 1 }} animate={{ opacity: 0 }} transition={{ duration: 1, delay: 0.3 }} />
                )}
              </div>
            );
          }))}
        </div>
      </div>
      {currentGame && currentGame.state.status === 'playing' && (
        <div className="flex items-center justify-center gap-2 mt-2">
          <motion.div className="w-2.5 h-2.5 rounded-full"
            style={{ backgroundColor: curPlayer === Player.ONE ? '#81b64c' : '#666' }}
            animate={curPlayer === Player.ONE ? { scale: [1, 1.3, 1] } : {}} transition={{ duration: 1.5, repeat: Infinity }} />
          <span className="text-xs font-medium" style={{ color: '#8a8580' }}>
            {curPlayer === Player.ONE ? 'Your turn' : "Opponent's turn"}
          </span>
          {variant === GameVariant.REVERSE && (
            <span className="text-[10px] px-1.5 py-0.5 rounded font-bold" style={{ backgroundColor: 'rgba(245,158,11,0.15)', color: '#f59e0b' }}>REVERSE</span>
          )}
        </div>
      )}
    </div>
  );
}
