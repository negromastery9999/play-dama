import { PieceType, Player, GameStatus, GameVariant, Move, Position, GameState, BotDifficulty, posEqual } from './types';

const BOARD_SIZE = 8;
const ALL_DIAGONALS: [number, number][] = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const FORWARD_P1: [number, number][] = [[-1, -1], [-1, 1]];
const FORWARD_P2: [number, number][] = [[1, -1], [1, 1]];

export function createInitialBoard(): PieceType[][] {
  const board: PieceType[][] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    board[r] = [];
    for (let c = 0; c < BOARD_SIZE; c++) {
      if ((r + c) % 2 === 1) {
        if (r < 3) board[r][c] = PieceType.PLAYER2;
        else if (r > 4) board[r][c] = PieceType.PLAYER1;
        else board[r][c] = PieceType.EMPTY;
      } else {
        board[r][c] = PieceType.EMPTY;
      }
    }
  }
  return board;
}

export function createInitialState(variant: GameVariant = GameVariant.CLASSIC): GameState {
  return {
    board: createInitialBoard(),
    currentPlayer: Player.ONE,
    moves: [],
    status: GameStatus.PLAYING,
    capturedByPlayer1: 0,
    capturedByPlayer2: 0,
    moveCount: 0,
    halfMoveClock: 0,
    positionHistory: [boardToString(createInitialBoard())],
    variant,
  };
}

export function boardToString(board: PieceType[][]): string {
  return board.map(row => row.join('')).join('|');
}

export function isKing(piece: PieceType): boolean {
  return piece === PieceType.KING1 || piece === PieceType.KING2;
}

export function getOwner(piece: PieceType): Player | null {
  if (piece === PieceType.PLAYER1 || piece === PieceType.KING1) return Player.ONE;
  if (piece === PieceType.PLAYER2 || piece === PieceType.KING2) return Player.TWO;
  return null;
}

export function isOpponent(piece: PieceType, player: Player): boolean {
  const owner = getOwner(piece);
  return owner !== null && owner !== player;
}

export function isInBounds(r: number, c: number): boolean {
  return r >= 0 && r < BOARD_SIZE && c >= 0 && c < BOARD_SIZE;
}

export function countPieces(board: PieceType[][], player: Player): number {
  let count = 0;
  const types = player === Player.ONE ? [PieceType.PLAYER1, PieceType.KING1] : [PieceType.PLAYER2, PieceType.KING2];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (types.includes(board[r][c])) count++;
    }
  }
  return count;
}

export function getPlayerPieces(board: PieceType[][], player: Player): Position[] {
  const pieces: Position[] = [];
  const types = player === Player.ONE ? [PieceType.PLAYER1, PieceType.KING1] : [PieceType.PLAYER2, PieceType.KING2];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      if (types.includes(board[r][c])) pieces.push({ row: r, col: c });
    }
  }
  return pieces;
}

// ==================== SIMPLE MOVES ====================

export function getSimpleMoves(board: PieceType[][], pos: Position): Move[] {
  const piece = board[pos.row][pos.col];
  if (piece === PieceType.EMPTY) return [];
  const player = getOwner(piece)!;

  if (isKing(piece)) {
    return getFlyingKingSimpleMoves(board, pos);
  }

  // Normal piece: forward diagonal, 1 square
  const directions = player === Player.ONE ? FORWARD_P1 : FORWARD_P2;
  const moves: Move[] = [];
  for (const [dr, dc] of directions) {
    const nr = pos.row + dr;
    const nc = pos.col + dc;
    if (isInBounds(nr, nc) && board[nr][nc] === PieceType.EMPTY) {
      const isPromotion = (player === Player.ONE && nr === 0) || (player === Player.TWO && nr === BOARD_SIZE - 1);
      moves.push({
        from: { ...pos },
        to: { row: nr, col: nc },
        captures: [],
        path: [{ row: nr, col: nc }],
        isPromotion,
      });
    }
  }
  return moves;
}

function getFlyingKingSimpleMoves(board: PieceType[][], pos: Position): Move[] {
  const moves: Move[] = [];
  for (const [dr, dc] of ALL_DIAGONALS) {
    let r = pos.row + dr;
    let c = pos.col + dc;
    while (isInBounds(r, c) && board[r][c] === PieceType.EMPTY) {
      moves.push({
        from: { ...pos },
        to: { row: r, col: c },
        captures: [],
        path: [{ row: r, col: c }],
        isPromotion: false,
      });
      r += dr;
      c += dc;
    }
  }
  return moves;
}

// ==================== CAPTURE MOVES ====================

export function getCaptureMoves(board: PieceType[][], pos: Position): Move[] {
  const piece = board[pos.row][pos.col];
  if (piece === PieceType.EMPTY) return [];
  const player = getOwner(piece)!;

  if (isKing(piece)) {
    return getFlyingKingCaptureMoves(board, pos, player);
  } else {
    return getNormalCaptureMoves(board, pos, player);
  }
}

function getNormalCaptureMoves(board: PieceType[][], pos: Position, player: Player): Move[] {
  const results: Move[] = [];

  function dfs(
    currentBoard: PieceType[][],
    currentPos: Position,
    capturedSoFar: Position[],
    pathSoFar: Position[]
  ) {
    const currentPiece = currentBoard[currentPos.row][currentPos.col];
    // Filipino Dama: normal pieces capture in ALL 4 diagonal directions
    let foundCapture = false;

    for (const [dr, dc] of ALL_DIAGONALS) {
      const midR = currentPos.row + dr;
      const midC = currentPos.col + dc;
      const landR = currentPos.row + 2 * dr;
      const landC = currentPos.col + 2 * dc;

      if (!isInBounds(landR, landC)) continue;
      if (currentBoard[landR][landC] !== PieceType.EMPTY) continue;
      if (!isOpponent(currentBoard[midR][midC], player)) continue;
      if (capturedSoFar.some(c => c.row === midR && c.col === midC)) continue;

      foundCapture = true;
      const newCaptures = [...capturedSoFar, { row: midR, col: midC }];
      const newPath = [...pathSoFar, { row: landR, col: landC }];

      const wouldPromote = !isKing(currentPiece) && (
        (player === Player.ONE && landR === 0) ||
        (player === Player.TWO && landR === BOARD_SIZE - 1)
      );

      if (wouldPromote) {
        results.push({
          from: pos,
          to: { row: landR, col: landC },
          captures: newCaptures,
          path: newPath,
          isPromotion: true,
        });
        continue;
      }

      const newBoard = currentBoard.map(row => [...row]);
      newBoard[currentPos.row][currentPos.col] = PieceType.EMPTY;
      newBoard[midR][midC] = PieceType.EMPTY;
      newBoard[landR][landC] = currentPiece;

      dfs(newBoard, { row: landR, col: landC }, newCaptures, newPath);
    }

    if (!foundCapture && capturedSoFar.length > 0) {
      results.push({
        from: pos,
        to: currentPos,
        captures: [...capturedSoFar],
        path: [...pathSoFar],
        isPromotion: false,
      });
    }
  }

  dfs(board, pos, [], []);
  return results;
}

function getFlyingKingCaptureMoves(board: PieceType[][], pos: Position, player: Player): Move[] {
  const results: Move[] = [];

  function dfs(
    currentBoard: PieceType[][],
    currentPos: Position,
    capturedSoFar: Position[],
    pathSoFar: Position[]
  ) {
    let foundCapture = false;

    for (const [dr, dc] of ALL_DIAGONALS) {
      let r = currentPos.row + dr;
      let c = currentPos.col + dc;

      // Slide along diagonal looking for an opponent piece
      while (isInBounds(r, c)) {
        const piece = currentBoard[r][c];

        if (piece !== PieceType.EMPTY) {
          if (isOpponent(piece, player) && !capturedSoFar.some(cap => cap.row === r && cap.col === c)) {
            const capturePos = { row: r, col: c };

            // Find all possible landing squares beyond the captured piece
            let landR = r + dr;
            let landC = c + dc;

            while (isInBounds(landR, landC) && currentBoard[landR][landC] === PieceType.EMPTY) {
              foundCapture = true;

              const newCaptures = [...capturedSoFar, capturePos];
              const newPath = [...pathSoFar, { row: landR, col: landC }];

              // Apply capture to board copy
              const newBoard = currentBoard.map(row => [...row]);
              newBoard[currentPos.row][currentPos.col] = PieceType.EMPTY;
              newBoard[capturePos.row][capturePos.col] = PieceType.EMPTY;
              newBoard[landR][landC] = currentBoard[currentPos.row][currentPos.col];

              dfs(newBoard, { row: landR, col: landC }, newCaptures, newPath);

              landR += dr;
              landC += dc;
            }
          }
          // Blocked by a piece (friendly or already-captured opponent)
          break;
        }

        r += dr;
        c += dc;
      }
    }

    if (!foundCapture && capturedSoFar.length > 0) {
      results.push({
        from: pos,
        to: currentPos,
        captures: [...capturedSoFar],
        path: [...pathSoFar],
        isPromotion: false,
      });
    }
  }

  dfs(board, pos, [], []);
  return results;
}

// ==================== VALID MOVES ====================

export function getAllValidMoves(board: PieceType[][], player: Player): Move[] {
  const pieces = getPlayerPieces(board, player);
  const allCaptures: Move[] = [];
  const allSimple: Move[] = [];

  for (const p of pieces) {
    allCaptures.push(...getCaptureMoves(board, p));
    allSimple.push(...getSimpleMoves(board, p));
  }

  if (allCaptures.length > 0) return allCaptures;
  return allSimple;
}

export function getMovesForPiece(board: PieceType[][], pos: Position, player: Player): Move[] {
  const piece = board[pos.row][pos.col];
  if (piece === PieceType.EMPTY || getOwner(piece) !== player) return [];
  const allMoves = getAllValidMoves(board, player);
  return allMoves.filter(m => posEqual(m.from, pos));
}

// ==================== APPLY MOVE ====================

export function applyMove(state: GameState, move: Move): GameState {
  const newBoard = state.board.map(row => [...row]);
  const piece = newBoard[move.from.row][move.from.col];
  const player = getOwner(piece)!;

  for (const cap of move.captures) {
    newBoard[cap.row][cap.col] = PieceType.EMPTY;
  }

  newBoard[move.from.row][move.from.col] = PieceType.EMPTY;

  if (move.isPromotion) {
    newBoard[move.to.row][move.to.col] = player === Player.ONE ? PieceType.KING1 : PieceType.KING2;
  } else {
    newBoard[move.to.row][move.to.col] = piece;
  }

  const capturedCount = move.captures.length;
  const newCapturedByP1 = state.capturedByPlayer1 + (player === Player.ONE ? capturedCount : 0);
  const newCapturedByP2 = state.capturedByPlayer2 + (player === Player.TWO ? capturedCount : 0);
  const newHalfMoveClock = (capturedCount > 0 || move.isPromotion) ? 0 : state.halfMoveClock + 1;
  const posStr = boardToString(newBoard) + (player === Player.ONE ? Player.TWO : Player.ONE);
  const newPositionHistory = [...state.positionHistory, posStr];

  const nextPlayer = player === Player.ONE ? Player.TWO : Player.ONE;
  const nextPieces = countPieces(newBoard, nextPlayer);
  let newStatus = state.status;
  let newWinner = state.winner;

  if (nextPieces === 0) {
    if (state.variant === GameVariant.REVERSE) {
      newStatus = GameStatus.WON;
      newWinner = nextPlayer;
    } else {
      newStatus = GameStatus.WON;
      newWinner = player;
    }
  } else {
    const nextMoves = getAllValidMoves(newBoard, nextPlayer);
    if (nextMoves.length === 0) {
      newStatus = GameStatus.WON;
      newWinner = player;
    }
  }

  if (newStatus === GameStatus.PLAYING) {
    const lastPos = newPositionHistory[newPositionHistory.length - 1];
    const occurrences = newPositionHistory.filter(p => p === lastPos).length;
    if (occurrences >= 3) {
      newStatus = GameStatus.DRAW;
    }
  }

  if (newStatus === GameStatus.PLAYING && newHalfMoveClock >= 100) {
    newStatus = GameStatus.DRAW;
  }

  return {
    board: newBoard,
    currentPlayer: nextPlayer,
    moves: [...state.moves, move],
    status: newStatus,
    winner: newWinner,
    capturedByPlayer1: newCapturedByP1,
    capturedByPlayer2: newCapturedByP2,
    moveCount: state.moveCount + 1,
    lastMove: move,
    halfMoveClock: newHalfMoveClock,
    positionHistory: newPositionHistory,
    variant: state.variant,
  };
}

export function isValidMove(board: PieceType[][], move: Move, player: Player): boolean {
  const validMoves = getAllValidMoves(board, player);
  return validMoves.some(m =>
    posEqual(m.from, move.from) &&
    posEqual(m.to, move.to) &&
    m.captures.length === move.captures.length &&
    m.captures.every((c, i) => posEqual(c, move.captures[i]))
  );
}

// ==================== BOT AI ====================

function evaluateBoard(board: PieceType[][], botPlayer: Player, variant: GameVariant): number {
  let score = 0;

  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const piece = board[r][c];
      const owner = getOwner(piece);
      if (owner === null) continue;

      let value = 0;
      if (isKing(piece)) {
        value = 5;
        // Flying king: center is more valuable for mobility
        const centerDist = Math.abs(r - 3.5) + Math.abs(c - 3.5);
        value += (7 - centerDist) * 0.1;
      } else {
        value = 3;
        if (owner === Player.ONE) value += (7 - r) * 0.15;
        else value += r * 0.15;
      }

      const centerDist = Math.abs(r - 3.5) + Math.abs(c - 3.5);
      value += (7 - centerDist) * 0.03;

      if (!isKing(piece)) {
        if (owner === Player.ONE && r === 7) value += 0.3;
        if (owner === Player.TWO && r === 0) value += 0.3;
      }

      score += owner === botPlayer ? value : -value;
    }
  }

  if (variant === GameVariant.REVERSE) {
    score = -score;
  }

  return score;
}

function minimax(
  board: PieceType[][],
  player: Player,
  botPlayer: Player,
  variant: GameVariant,
  depth: number,
  alpha: number,
  beta: number,
  isMaximizing: boolean
): { score: number; move: Move | null } {
  const moves = getAllValidMoves(board, player);
  const opponent = player === Player.ONE ? Player.TWO : Player.ONE;

  if (moves.length === 0) {
    const winner = opponent;
    const score = winner === botPlayer ? 1000 + depth : -1000 - depth;
    return { score, move: null };
  }

  if (depth === 0) {
    return { score: evaluateBoard(board, botPlayer, variant), move: null };
  }

  let bestMove = moves[0];

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of moves) {
      const newBoard = applyMoveToBoard(board, move, player);
      const nextPlayer = opponent;
      const result = minimax(newBoard, nextPlayer, botPlayer, variant, depth - 1, alpha, beta, nextPlayer === botPlayer);
      if (result.score > maxEval) {
        maxEval = result.score;
        bestMove = move;
      }
      alpha = Math.max(alpha, result.score);
      if (beta <= alpha) break;
    }
    return { score: maxEval, move: bestMove };
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      const newBoard = applyMoveToBoard(board, move, player);
      const nextPlayer = opponent;
      const result = minimax(newBoard, nextPlayer, botPlayer, variant, depth - 1, alpha, beta, nextPlayer === botPlayer);
      if (result.score < minEval) {
        minEval = result.score;
        bestMove = move;
      }
      beta = Math.min(beta, result.score);
      if (beta <= alpha) break;
    }
    return { score: minEval, move: bestMove };
  }
}

function applyMoveToBoard(board: PieceType[][], move: Move, player: Player): PieceType[][] {
  const newBoard = board.map(row => [...row]);
  const piece = newBoard[move.from.row][move.from.col];
  for (const cap of move.captures) newBoard[cap.row][cap.col] = PieceType.EMPTY;
  newBoard[move.from.row][move.from.col] = PieceType.EMPTY;
  if (move.isPromotion) {
    newBoard[move.to.row][move.to.col] = player === Player.ONE ? PieceType.KING1 : PieceType.KING2;
  } else {
    newBoard[move.to.row][move.to.col] = piece;
  }
  return newBoard;
}

export function getBotMove(board: PieceType[][], player: Player, difficulty: BotDifficulty, variant: GameVariant): Move {
  const moves = getAllValidMoves(board, player);
  if (moves.length === 0) throw new Error('No moves available');
  if (moves.length === 1) return moves[0];

  switch (difficulty) {
    case BotDifficulty.EASY:
      return getEasyMove(moves);
    case BotDifficulty.MEDIUM:
      return getMediumMove(moves, board, player, variant);
    case BotDifficulty.HARD:
      return getHardMove(board, player, variant);
  }
}

function getEasyMove(moves: Move[]): Move {
  const captures = moves.filter(m => m.captures.length > 0);
  if (captures.length > 0 && Math.random() < 0.5) {
    return captures[Math.floor(Math.random() * captures.length)];
  }
  return moves[Math.floor(Math.random() * moves.length)];
}

function getMediumMove(moves: Move[], board: PieceType[][], player: Player, variant: GameVariant): Move {
  const captures = moves.filter(m => m.captures.length > 0);
  if (captures.length > 0) {
    captures.sort((a, b) => b.captures.length - a.captures.length);
    return captures[0];
  }

  let bestScore = -Infinity;
  let bestMoves: Move[] = [];
  for (const move of moves) {
    const newBoard = applyMoveToBoard(board, move, player);
    const score = evaluateBoard(newBoard, player, variant);
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [move];
    } else if (score === bestScore) {
      bestMoves.push(move);
    }
  }
  return bestMoves[Math.floor(Math.random() * bestMoves.length)];
}

function getHardMove(board: PieceType[][], player: Player, variant: GameVariant): Move {
  const depth = variant === GameVariant.REVERSE ? 5 : 6;
  const result = minimax(board, player, player, variant, depth, -Infinity, Infinity, true);
  return result.move || getAllValidMoves(board, player)[0];
}

export function getBotThinkTime(difficulty: BotDifficulty): number {
  switch (difficulty) {
    case BotDifficulty.EASY: return 500 + Math.random() * 1000;
    case BotDifficulty.MEDIUM: return 1000 + Math.random() * 1500;
    case BotDifficulty.HARD: return 1500 + Math.random() * 2500;
  }
}

export function cloneBoard(board: PieceType[][]): PieceType[][] {
  return board.map(row => [...row]);
}
