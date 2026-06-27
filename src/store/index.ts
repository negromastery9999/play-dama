import { create } from 'zustand';
import {
  UserProfile, ThemeMode, AppSettings, Page, GameMode, GameVariant,
  Notification, GameSession, BotDifficulty, Position, Move, Player, GameStatus,
} from '../game/types';
import { applyMove, getMovesForPiece } from '../game/engine';
import { AuthService, GameService, MatchmakingService, SettingsService, SoundService, LeaderboardService } from '../services';
import { LeaderboardEntry } from '../game/types';

function getEffectiveTheme(theme: ThemeMode): 'light' | 'dark' {
  if (theme === ThemeMode.AUTO) return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  return theme as 'light' | 'dark';
}

interface AppStore {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoadingAuth: boolean;
  currentPage: Page;
  sidebarOpen: boolean;
  effectiveTheme: 'light' | 'dark';
  settings: AppSettings;
  currentGame: GameSession | null;
  selectedPiece: Position | null;
  validMoves: Move[];
  isBotThinking: boolean;
  botDifficulty: BotDifficulty;
  gameVariant: GameVariant;
  gameResult: { result: 'win' | 'loss' | 'draw'; ratingChange: number } | null;
  matchmakingState: 'idle' | 'searching' | 'found';
  matchmakingMode: GameMode | null;
  matchmakingStartTime: number;
  matchmakingOpponent: LeaderboardEntry | null;
  notifications: Notification[];
  viewProfileUid: string | null;

  login: () => Promise<void>;
  logout: () => void;
  setCurrentPage: (page: Page) => void;
  toggleSidebar: () => void;
  setTheme: (theme: ThemeMode) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  setGameVariant: (variant: GameVariant) => void;
  createBotGame: (difficulty: BotDifficulty) => void;
  createRankedGame: () => void;
  createNormalGame: () => void;
  selectPiece: (pos: Position) => void;
  makeMove: (move: Move) => void;
  deselectPiece: () => void;
  resign: () => void;
  offerDraw: () => void;
  startMatchmaking: (mode: GameMode) => void;
  cancelMatchmaking: () => void;
  addNotification: (notification: Omit<Notification, 'id' | 'timestamp' | 'read'>) => void;
  markNotificationRead: (id: string) => void;
  clearGameResult: () => void;
  flipBoard: () => void;
  setViewProfile: (uid: string | null) => void;
  updateUsername: (username: string) => void;
  setBoardTheme: (id: string) => void;
  setPieceTheme: (id: string) => void;
  togglePremium: () => void;
}

export const useAppStore = create<AppStore>((set, get) => ({
  user: null, isAuthenticated: false, isLoadingAuth: true,
  currentPage: Page.HOME, sidebarOpen: false,
  effectiveTheme: 'dark', settings: SettingsService.getSettings(),
  currentGame: null, selectedPiece: null, validMoves: [], isBotThinking: false,
  botDifficulty: BotDifficulty.MEDIUM, gameVariant: GameVariant.CLASSIC, gameResult: null,
  matchmakingState: 'idle', matchmakingMode: null, matchmakingStartTime: 0, matchmakingOpponent: null,
  notifications: [], viewProfileUid: null,

  login: async () => {
    set({ isLoadingAuth: true });
    try {
      const user = await AuthService.loginWithGoogle();
      const settings = SettingsService.getSettings();
      set({ user, isAuthenticated: true, isLoadingAuth: false, settings, effectiveTheme: getEffectiveTheme(settings.theme), currentPage: Page.DASHBOARD });
    } catch { set({ isLoadingAuth: false }); }
  },

  logout: () => {
    AuthService.logout();
    set({ user: null, isAuthenticated: false, currentGame: null, selectedPiece: null, validMoves: [], currentPage: Page.HOME, matchmakingState: 'idle' });
  },

  setCurrentPage: (page) => {
    SoundService.playClick(get().settings.sound.volume * 0.3);
    set({ currentPage: page, sidebarOpen: false });
  },

  toggleSidebar: () => set(s => ({ sidebarOpen: !s.sidebarOpen })),

  setTheme: (theme) => {
    const settings = { ...get().settings, theme };
    SettingsService.saveSettings(settings);
    set({ settings, effectiveTheme: getEffectiveTheme(theme) });
  },

  updateSettings: (updates) => {
    const settings = { ...get().settings, ...updates };
    SettingsService.saveSettings(settings);
    set({ settings });
  },

  setGameVariant: (variant) => set({ gameVariant: variant }),

  createBotGame: (difficulty) => {
    const user = get().user;
    if (!user) return;
    const variant = get().gameVariant;
    const session = GameService.createBotGame(user, difficulty, variant);
    set({ currentGame: session, selectedPiece: null, validMoves: [], isBotThinking: false, botDifficulty: difficulty, gameResult: null, currentPage: Page.GAME, matchmakingState: 'idle' });
  },

  createRankedGame: () => {
    const user = get().user;
    if (!user) return;
    const variant = get().gameVariant;
    const lb = LeaderboardService.getLeaderboard();
    const range = { min: user.rating - 200, max: user.rating + 200 };
    const candidates = lb.filter(e => e.rating >= range.min && e.rating <= range.max && e.uid !== user.uid);
    const opponent = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : lb[0];
    const session = GameService.createRankedGame(user, opponent, variant);
    set({ currentGame: session, selectedPiece: null, validMoves: [], isBotThinking: false, gameResult: null, currentPage: Page.GAME, matchmakingState: 'idle' });
  },

  createNormalGame: () => {
    const user = get().user;
    if (!user) return;
    const variant = get().gameVariant;
    const lb = LeaderboardService.getLeaderboard();
    const opponent = lb[Math.floor(Math.random() * lb.length)];
    const session = GameService.createNormalGame(user, opponent, variant);
    set({ currentGame: session, selectedPiece: null, validMoves: [], isBotThinking: false, gameResult: null, currentPage: Page.GAME, matchmakingState: 'idle' });
  },

  selectPiece: (pos) => {
    const { currentGame, settings } = get();
    if (!currentGame) return;
    const state = currentGame.state;
    if (state.status !== 'playing') return;

    const { selectedPiece, validMoves } = get();
    if (selectedPiece) {
      const move = validMoves.find(m => m.to.row === pos.row && m.to.col === pos.col);
      if (move) { get().makeMove(move); return; }
    }

    const player = Player.ONE;
    const piece = state.board[pos.row][pos.col];
    const pieceOwner = piece === 1 || piece === 3 ? Player.ONE : piece === 2 || piece === 4 ? Player.TWO : null;
    if (pieceOwner !== player) { set({ selectedPiece: null, validMoves: [] }); return; }
    const moves = getMovesForPiece(state.board, pos, player);
    if (settings.sound.moveSound) SoundService.playClick(settings.sound.volume * 0.3);
    set({ selectedPiece: pos, validMoves: moves });
  },

  makeMove: (move) => {
    const { currentGame, settings, user } = get();
    if (!currentGame || !user) return;
    const newState = applyMove(currentGame.state, move);
    const newSession = { ...currentGame, state: newState };

    if (move.isPromotion && settings.sound.moveSound) SoundService.playPromotion(settings.sound.volume);
    else if (move.captures.length > 0 && settings.sound.captureSound) SoundService.playCapture(settings.sound.volume);
    else if (settings.sound.moveSound) SoundService.playMove(settings.sound.volume);

    if (newState.status !== 'playing') {
      const result = GameService.finishGame(newSession, user);
      set({ currentGame: newSession, selectedPiece: null, validMoves: [], user: result.updatedUser, gameResult: { result: newState.winner === Player.ONE ? 'win' : newState.winner === Player.TWO ? 'loss' : 'draw', ratingChange: result.ratingChange } });
      if (newState.winner === Player.ONE && settings.sound.victorySound) SoundService.playVictory(settings.sound.volume);
      else if (newState.winner === Player.TWO && settings.sound.defeatSound) SoundService.playDefeat(settings.sound.volume);
      return;
    }

    set({ currentGame: newSession, selectedPiece: null, validMoves: [] });

    const isOpponentTurn = newState.currentPlayer === Player.TWO;
    if (isOpponentTurn && (currentGame.mode === GameMode.BOT || currentGame.mode === GameMode.RANKED || currentGame.mode === GameMode.NORMAL)) {
      set({ isBotThinking: true });
      const { botDifficulty } = get();
      const thinkTime = currentGame.mode === GameMode.BOT ? (800 + Math.random() * 1500) : (1500 + Math.random() * 2000);
      const effectiveDifficulty = currentGame.mode === GameMode.BOT ? botDifficulty : BotDifficulty.MEDIUM;
      setTimeout(() => {
        const s = get();
        if (!s.currentGame || s.currentGame.state.currentPlayer !== Player.TWO) return;
        const botResult = GameService.processBotMove(s.currentGame, effectiveDifficulty);
        const botSession = botResult.session;

        if (botSession.state.lastMove && botSession.state.lastMove.captures.length > 0 && settings.sound.captureSound) SoundService.playCapture(settings.sound.volume);
        else if (settings.sound.moveSound) SoundService.playMove(settings.sound.volume);

        if (botSession.state.status !== 'playing') {
          const finishResult = GameService.finishGame(botSession, s.user!);
          set({ currentGame: botSession, isBotThinking: false, user: finishResult.updatedUser, gameResult: { result: botSession.state.winner === Player.ONE ? 'win' : botSession.state.winner === Player.TWO ? 'loss' : 'draw', ratingChange: finishResult.ratingChange } });
          if (botSession.state.winner === Player.ONE && settings.sound.victorySound) SoundService.playVictory(settings.sound.volume);
          else if (botSession.state.winner === Player.TWO && settings.sound.defeatSound) SoundService.playDefeat(settings.sound.volume);
        } else {
          set({ currentGame: botSession, isBotThinking: false });
        }
      }, thinkTime);
    }
  },

  deselectPiece: () => set({ selectedPiece: null, validMoves: [] }),

  resign: () => {
    const { currentGame, user, settings } = get();
    if (!currentGame || !user) return;
    const newSession = { ...currentGame, state: { ...currentGame.state, status: GameStatus.WON, winner: Player.TWO } };
    const result = GameService.finishGame(newSession, user);
    set({ currentGame: newSession, user: result.updatedUser, gameResult: { result: 'loss', ratingChange: result.ratingChange }, selectedPiece: null, validMoves: [] });
    if (settings.sound.defeatSound) SoundService.playDefeat(settings.sound.volume);
  },

  offerDraw: () => {
    const { currentGame, user, botDifficulty } = get();
    if (!currentGame || !user) return;
    const acceptChance = botDifficulty === BotDifficulty.EASY ? 0.4 : botDifficulty === BotDifficulty.MEDIUM ? 0.2 : 0.05;
    if (Math.random() < acceptChance) {
      const newSession = { ...currentGame, state: { ...currentGame.state, status: GameStatus.DRAW } };
      const result = GameService.finishGame(newSession, user);
      set({ currentGame: newSession, user: result.updatedUser, gameResult: { result: 'draw', ratingChange: result.ratingChange }, selectedPiece: null, validMoves: [] });
      get().addNotification({ type: 'info', title: 'Draw Accepted', message: 'Your opponent accepted the draw offer.' });
    } else {
      get().addNotification({ type: 'info', title: 'Draw Declined', message: 'Your opponent declined the draw offer.' });
    }
  },

  startMatchmaking: (mode) => {
    const user = get().user;
    if (!user) return;
    set({ matchmakingState: 'searching', matchmakingMode: mode, matchmakingStartTime: Date.now(), matchmakingOpponent: null });
    MatchmakingService.findOpponent(user.rating, mode).then(opponent => {
      const state = get();
      if (state.matchmakingState !== 'searching') return;
      set({ matchmakingState: 'found', matchmakingOpponent: opponent });
      if (state.settings.sound.notificationSound) SoundService.playNotification(state.settings.sound.volume);
      setTimeout(() => {
        const s = get();
        if (s.matchmakingState !== 'found') return;
        if (mode === GameMode.RANKED) s.createRankedGame();
        else s.createNormalGame();
      }, 2000);
    });
  },

  cancelMatchmaking: () => set({ matchmakingState: 'idle', matchmakingMode: null, matchmakingOpponent: null }),

  addNotification: (notification) => {
    const n: Notification = { ...notification, id: `notif_${Date.now()}`, timestamp: Date.now(), read: false };
    set(s => ({ notifications: [n, ...s.notifications].slice(0, 50) }));
  },

  markNotificationRead: (id) => set(s => ({ notifications: s.notifications.map(n => n.id === id ? { ...n, read: true } : n) })),

  clearGameResult: () => set({ gameResult: null, currentGame: null }),

  flipBoard: () => set(s => ({ settings: { ...s.settings, boardFlipped: !s.settings.boardFlipped } })),

  setViewProfile: (uid) => set({ viewProfileUid: uid }),

  updateUsername: (username) => {
    const user = get().user;
    if (!user) return;
    const updated = AuthService.updateUser({ ...user, username });
    if (updated) set({ user: updated });
  },

  setBoardTheme: (id) => {
    const settings = { ...get().settings, boardThemeId: id };
    SettingsService.saveSettings(settings);
    const user = get().user;
    if (user) { const u = AuthService.updateUser({ ...user, boardThemeId: id }); if (u) set({ user: u }); }
    set({ settings });
  },

  setPieceTheme: (id) => {
    const settings = { ...get().settings, pieceThemeId: id };
    SettingsService.saveSettings(settings);
    const user = get().user;
    if (user) { const u = AuthService.updateUser({ ...user, pieceThemeId: id }); if (u) set({ user: u }); }
    set({ settings });
  },

  togglePremium: () => {
    const user = get().user;
    if (!user) return;
    const updated = AuthService.updateUser({ ...user, isPremium: !user.isPremium });
    if (updated) set({ user: updated });
  },
}));

// Initialize auth state from storage
setTimeout(() => {
  const user = AuthService.getUser();
  const settings = SettingsService.getSettings();
  if (user && AuthService.isLoggedIn()) {
    useAppStore.setState({ user, isAuthenticated: true, isLoadingAuth: false, settings, effectiveTheme: getEffectiveTheme(settings.theme), currentPage: Page.DASHBOARD });
  } else {
    useAppStore.setState({ isLoadingAuth: false });
  }
}, 0);
