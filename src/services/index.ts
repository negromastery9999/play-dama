import {
  UserProfile, ThemeMode, AppSettings, GameMode, GameVariant,
  LeaderboardEntry, MatchHistoryEntry, Player,
  GameSession, BotDifficulty, PlayerInfo,
} from '../game/types';
import { createInitialState, applyMove, getBotMove, getBotThinkTime } from '../game/engine';
import { calculateNewRatings, getInitialRating, getMatchmakingRatingRange } from '../utils/elo';
import { getBoardTheme, getPieceTheme, canUseTheme, BOARD_THEMES, PIECE_THEMES } from '../themes';

// ==================== Storage ====================
const STORAGE_KEYS = {
  USER: 'dama_user',
  SETTINGS: 'dama_settings',
  MATCH_HISTORY: 'dama_match_history',
  LEADERBOARD: 'dama_leaderboard',
  AUTH_TOKEN: 'dama_auth_token',
};

const storage = {
  get<T>(key: string): T | null {
    try { const val = localStorage.getItem(key); return val ? JSON.parse(val) : null; } catch { return null; }
  },
  set<T>(key: string, value: T): void {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  },
  remove(key: string): void {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  },
};

// ==================== Seed Data ====================
const COUNTRIES = ['PH', 'US', 'CA', 'AU', 'GB', 'JP', 'KR', 'SG', 'MY', 'AE', 'DE', 'FR', 'BR', 'MX', 'IN'];
const FIRST_NAMES = ['Juan', 'Maria', 'Pedro', 'Ana', 'Jose', 'Rosa', 'Miguel', 'Carmen', 'Rafael', 'Luisa', 'Carlos', 'Elena', 'Antonio', 'Isabel', 'Francisco', 'Teresa', 'Manuel', 'Dolores', 'Fernando', 'Pilar'];
const LAST_NAMES = ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Ocampo', 'Garcia', 'Mendoza', 'Torres', 'Tomas', 'Andres', 'Fernandez', 'Lopez', 'Gonzales', 'Hernandez', 'Perez', 'Sanchez', 'Ramirez', 'Flores', 'Rivera', 'Gomez'];

function randomFrom<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function generateUsername(): string { return `${randomFrom(FIRST_NAMES)}${randomFrom(LAST_NAMES)}${Math.floor(Math.random() * 999)}`; }
function generateAvatar(seed: string): string { return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(seed)}&backgroundColor=81b64c`; }

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };
}

function generateLeaderboard(): LeaderboardEntry[] {
  const rng = seededRandom(42);
  const entries: LeaderboardEntry[] = [];
  for (let i = 0; i < 100; i++) {
    const rating = Math.floor(800 + rng() * 1700);
    const totalGames = Math.floor(10 + rng() * 500);
    const winRate = 0.3 + rng() * 0.4;
    const wins = Math.floor(totalGames * winRate);
    const draws = Math.floor(totalGames * 0.05);
    const losses = totalGames - wins - draws;
    entries.push({ rank: 0, uid: `bot_${i}`, username: generateUsername(), avatar: generateAvatar(`bot${i}`), rating, country: randomFrom(COUNTRIES), wins, losses, draws, winRate: Math.round((wins / totalGames) * 100) });
  }
  entries.sort((a, b) => b.rating - a.rating);
  entries.forEach((e, i) => e.rank = i + 1);
  return entries;
}

function generateMatchHistory(uid: string): MatchHistoryEntry[] {
  const rng = seededRandom(parseInt(uid.replace(/\D/g, '') || '123'));
  const entries: MatchHistoryEntry[] = [];
  const modes = [GameMode.RANKED, GameMode.NORMAL, GameMode.BOT];
  const variants = [GameVariant.CLASSIC, GameVariant.REVERSE];
  const results: Array<'win' | 'loss' | 'draw'> = ['win', 'loss', 'draw'];

  for (let i = 0; i < 20; i++) {
    const result = randomFrom(results);
    const mode = randomFrom(modes);
    const variant = randomFrom(variants);
    const ratingChange = mode === GameMode.RANKED ? (result === 'win' ? Math.floor(5 + rng() * 25) : result === 'loss' ? -Math.floor(5 + rng() * 20) : Math.floor(-3 + rng() * 6)) : 0;
    const daysAgo = Math.floor(rng() * 60);
    const date = new Date(Date.now() - daysAgo * 86400000);
    entries.push({
      id: `match_${uid}_${i}`,
      opponentUsername: generateUsername(),
      opponentAvatar: generateAvatar(`opp${i}`),
      opponentRating: Math.floor(900 + rng() * 800),
      date: date.toISOString(),
      mode, variant, result, ratingChange,
      moves: Math.floor(20 + rng() * 80),
      duration: Math.floor(120 + rng() * 1800),
    });
  }
  entries.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return entries;
}

// ==================== Auth Service ====================
export const AuthService = {
  getUser(): UserProfile | null { return storage.get<UserProfile>(STORAGE_KEYS.USER); },
  isLoggedIn(): boolean { return !!storage.get(STORAGE_KEYS.AUTH_TOKEN); },

  async loginWithGoogle(): Promise<UserProfile> {
    await new Promise(resolve => setTimeout(resolve, 1500));
    const existingUser = storage.get<UserProfile>(STORAGE_KEYS.USER);
    if (existingUser) {
      existingUser.lastOnline = new Date().toISOString();
      storage.set(STORAGE_KEYS.USER, existingUser);
      storage.set(STORAGE_KEYS.AUTH_TOKEN, `token_${Date.now()}`);
      return existingUser;
    }

    const uid = `user_${Date.now()}`;
    const username = generateUsername();
    const newUser: UserProfile = {
      uid, username, email: `${username.toLowerCase()}@gmail.com`, avatar: generateAvatar(username),
      rating: getInitialRating(), highestRating: getInitialRating(),
      wins: 0, losses: 0, draws: 0, totalGames: 0, winRate: 0,
      currentStreak: 0, bestStreak: 0,
      dateJoined: new Date().toISOString(), lastOnline: new Date().toISOString(),
      country: 'PH', theme: ThemeMode.DARK,
      isPremium: false, boardThemeId: 'classic-green', pieceThemeId: 'classic-wooden',
    };
    storage.set(STORAGE_KEYS.USER, newUser);
    storage.set(STORAGE_KEYS.AUTH_TOKEN, `token_${Date.now()}`);
    return newUser;
  },

  logout(): void { storage.remove(STORAGE_KEYS.AUTH_TOKEN); },

  updateUser(updates: Partial<UserProfile>): UserProfile | null {
    const user = storage.get<UserProfile>(STORAGE_KEYS.USER);
    if (!user) return null;
    const updated = { ...user, ...updates };
    storage.set(STORAGE_KEYS.USER, updated);
    return updated;
  },
};

// ==================== Leaderboard Service ====================
let cachedLeaderboard: LeaderboardEntry[] | null = null;

export const LeaderboardService = {
  getLeaderboard(): LeaderboardEntry[] {
    if (!cachedLeaderboard) {
      cachedLeaderboard = storage.get<LeaderboardEntry[]>(STORAGE_KEYS.LEADERBOARD) || generateLeaderboard();
      storage.set(STORAGE_KEYS.LEADERBOARD, cachedLeaderboard);
    }
    return cachedLeaderboard;
  },
  updateWithUser(user: UserProfile): void {
    const lb = this.getLeaderboard();
    const existingIdx = lb.findIndex(e => e.uid === user.uid);
    const entry: LeaderboardEntry = { rank: 0, uid: user.uid, username: user.username, avatar: user.avatar, rating: user.rating, country: user.country, wins: user.wins, losses: user.losses, draws: user.draws, winRate: user.winRate };
    if (existingIdx >= 0) lb[existingIdx] = entry; else lb.push(entry);
    lb.sort((a, b) => b.rating - a.rating);
    lb.forEach((e, i) => e.rank = i + 1);
    cachedLeaderboard = lb;
    storage.set(STORAGE_KEYS.LEADERBOARD, lb);
  },
};

// ==================== Match History Service ====================
export const MatchHistoryService = {
  getHistory(uid: string): MatchHistoryEntry[] {
    return storage.get<MatchHistoryEntry[]>(`${STORAGE_KEYS.MATCH_HISTORY}_${uid}`) || generateMatchHistory(uid);
  },
  addEntry(uid: string, entry: MatchHistoryEntry): void {
    const history = this.getHistory(uid);
    history.unshift(entry);
    if (history.length > 100) history.pop();
    storage.set(`${STORAGE_KEYS.MATCH_HISTORY}_${uid}`, history);
  },
};

// ==================== Game Service ====================
export const GameService = {
  createBotGame(user: UserProfile, difficulty: BotDifficulty, variant: GameVariant): GameSession {
    const botRating = difficulty === BotDifficulty.EASY ? 800 : difficulty === BotDifficulty.MEDIUM ? 1200 : 1600;
    const botLabel = variant === GameVariant.REVERSE ? 'Reverse' : '';
    const botNames: Record<BotDifficulty, string> = {
      [BotDifficulty.EASY]: `DamaBot_${botLabel}Easy`,
      [BotDifficulty.MEDIUM]: `DamaBot_${botLabel}Medium`,
      [BotDifficulty.HARD]: `DamaBot_${botLabel}Hard`,
    };
    const player1: PlayerInfo = { uid: user.uid, username: user.username, avatar: user.avatar, rating: user.rating, country: user.country };
    const player2: PlayerInfo = { uid: `bot_${difficulty}`, username: botNames[difficulty], avatar: generateAvatar(botNames[difficulty]), rating: botRating, country: 'XX' };
    return { id: `game_${Date.now()}`, mode: GameMode.BOT, variant, player1, player2, state: createInitialState(variant), startTime: Date.now() };
  },

  createRankedGame(user: UserProfile, opponent: LeaderboardEntry, variant: GameVariant): GameSession {
    const player1: PlayerInfo = { uid: user.uid, username: user.username, avatar: user.avatar, rating: user.rating, country: user.country };
    const player2: PlayerInfo = { uid: opponent.uid, username: opponent.username, avatar: opponent.avatar, rating: opponent.rating, country: opponent.country };
    return { id: `game_${Date.now()}`, mode: GameMode.RANKED, variant, player1, player2, state: createInitialState(variant), startTime: Date.now() };
  },

  createNormalGame(user: UserProfile, opponent: LeaderboardEntry, variant: GameVariant): GameSession {
    const player1: PlayerInfo = { uid: user.uid, username: user.username, avatar: user.avatar, rating: user.rating, country: user.country };
    const player2: PlayerInfo = { uid: opponent.uid, username: opponent.username, avatar: opponent.avatar, rating: opponent.rating, country: opponent.country };
    return { id: `game_${Date.now()}`, mode: GameMode.NORMAL, variant, player1, player2, state: createInitialState(variant), startTime: Date.now() };
  },

  processBotMove(session: GameSession, difficulty: BotDifficulty): { session: GameSession; delay: number } {
    const state = session.state;
    const move = getBotMove(state.board, Player.TWO, difficulty, state.variant);
    const delay = getBotThinkTime(difficulty);
    const newState = applyMove(state, move);
    return { session: { ...session, state: newState }, delay };
  },

  finishGame(session: GameSession, user: UserProfile): { updatedUser: UserProfile; ratingChange: number } {
    const winner = session.state.winner;
    let result: 'win' | 'loss' | 'draw';
    let ratingChange = 0;

    if (session.state.status === 'draw') {
      result = 'draw';
    } else if (winner === Player.ONE) {
      result = 'win';
    } else {
      result = 'loss';
    }

    if (session.mode === GameMode.RANKED) {
      const ratings = calculateNewRatings(session.player1.rating, session.player2.rating, result === 'win' ? 1 : result === 'loss' ? 0 : 0.5, user.totalGames, Math.floor(Math.random() * 200) + 10);
      ratingChange = ratings.changeA;
    }

    const updatedUser = { ...user };
    updatedUser.totalGames += 1;
    if (result === 'win') {
      updatedUser.wins += 1;
      updatedUser.currentStreak += 1;
      if (updatedUser.currentStreak > updatedUser.bestStreak) updatedUser.bestStreak = updatedUser.currentStreak;
    } else if (result === 'loss') {
      updatedUser.losses += 1;
      updatedUser.currentStreak = 0;
    } else {
      updatedUser.draws += 1;
    }
    updatedUser.rating = Math.max(100, updatedUser.rating + ratingChange);
    if (updatedUser.rating > updatedUser.highestRating) updatedUser.highestRating = updatedUser.rating;
    updatedUser.winRate = updatedUser.totalGames > 0 ? Math.round((updatedUser.wins / updatedUser.totalGames) * 100) : 0;
    updatedUser.lastOnline = new Date().toISOString();

    const duration = Math.floor((Date.now() - session.startTime) / 1000);
    MatchHistoryService.addEntry(user.uid, {
      id: session.id, opponentUsername: session.player2.username, opponentAvatar: session.player2.avatar,
      opponentRating: session.player2.rating, date: new Date().toISOString(), mode: session.mode,
      variant: session.variant, result, ratingChange, moves: session.state.moveCount, duration,
    });

    AuthService.updateUser(updatedUser);
    LeaderboardService.updateWithUser(updatedUser);
    return { updatedUser, ratingChange };
  },
};

// ==================== Matchmaking Service ====================
export const MatchmakingService = {
  findOpponent(userRating: number, _mode: GameMode): Promise<LeaderboardEntry> {
    return new Promise((resolve) => {
      const startTime = Date.now();
      const maxWait = 15000;
      const checkInterval = 500;
      const search = () => {
        const elapsed = (Date.now() - startTime) / 1000;
        if (elapsed >= maxWait) {
          const lb = LeaderboardService.getLeaderboard();
          const range = getMatchmakingRatingRange(userRating, elapsed);
          const candidates = lb.filter(e => e.rating >= range.min && e.rating <= range.max);
          resolve(candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : lb[0]);
          return;
        }
        const range = getMatchmakingRatingRange(userRating, elapsed);
        const lb = LeaderboardService.getLeaderboard();
        const candidates = lb.filter(e => e.rating >= range.min && e.rating <= range.max && e.uid !== 'current_user');
        if (candidates.length > 0 && Math.random() < 0.3 + (elapsed / maxWait) * 0.7) {
          resolve(candidates[Math.floor(Math.random() * candidates.length)]);
          return;
        }
        setTimeout(search, checkInterval);
      };
      setTimeout(search, 2000);
    });
  },
};

// ==================== Sound Service ====================
let audioContext: AudioContext | null = null;
function getAudioContext(): AudioContext { if (!audioContext) audioContext = new AudioContext(); return audioContext; }

export const SoundService = {
  playMove(volume: number = 0.3): void {
    try {
      const ctx = getAudioContext(); const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(600, ctx.currentTime); osc.frequency.exponentialRampToValueAtTime(400, ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(volume, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.08);
    } catch { /* ignore */ }
  },
  playCapture(volume: number = 0.4): void {
    try {
      const ctx = getAudioContext(); const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination); osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, ctx.currentTime); osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(volume, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.15);
    } catch { /* ignore */ }
  },
  playVictory(volume: number = 0.3): void {
    try {
      const ctx = getAudioContext(); [523, 659, 784, 1047].forEach((freq, i) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15);
        gain.gain.setValueAtTime(volume, ctx.currentTime + i * 0.15); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.15 + 0.3);
        osc.start(ctx.currentTime + i * 0.15); osc.stop(ctx.currentTime + i * 0.15 + 0.3);
      });
    } catch { /* ignore */ }
  },
  playDefeat(volume: number = 0.3): void {
    try {
      const ctx = getAudioContext(); [400, 350, 300, 200].forEach((freq, i) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination); osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.2);
        gain.gain.setValueAtTime(volume * 0.5, ctx.currentTime + i * 0.2); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.2 + 0.3);
        osc.start(ctx.currentTime + i * 0.2); osc.stop(ctx.currentTime + i * 0.2 + 0.3);
      });
    } catch { /* ignore */ }
  },
  playNotification(volume: number = 0.2): void {
    try {
      const ctx = getAudioContext(); const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(800, ctx.currentTime); osc.frequency.setValueAtTime(1000, ctx.currentTime + 0.1);
      gain.gain.setValueAtTime(volume, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.2);
    } catch { /* ignore */ }
  },
  playClick(volume: number = 0.15): void {
    try {
      const ctx = getAudioContext(); const osc = ctx.createOscillator(); const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.setValueAtTime(1000, ctx.currentTime);
      gain.gain.setValueAtTime(volume, ctx.currentTime); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.03);
      osc.start(ctx.currentTime); osc.stop(ctx.currentTime + 0.03);
    } catch { /* ignore */ }
  },
  playPromotion(volume: number = 0.35): void {
    try {
      const ctx = getAudioContext(); [440, 554, 659].forEach((freq, i) => {
        const osc = ctx.createOscillator(); const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination); osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
        gain.gain.setValueAtTime(volume, ctx.currentTime + i * 0.1); gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.1 + 0.2);
        osc.start(ctx.currentTime + i * 0.1); osc.stop(ctx.currentTime + i * 0.1 + 0.2);
      });
    } catch { /* ignore */ }
  },
};

// ==================== Settings Service ====================
const DEFAULT_SETTINGS: AppSettings = {
  theme: ThemeMode.DARK,
  sound: { moveSound: true, captureSound: true, victorySound: true, defeatSound: true, notificationSound: true, volume: 0.5 },
  showLegalMoves: true, showLastMove: true, boardFlipped: false, animationsEnabled: true,
  boardThemeId: 'classic-green', pieceThemeId: 'classic-wooden',
  highlightStyle: 'dot', moveAnimationSpeed: 200, animationQuality: 'high',
};

export const SettingsService = {
  getSettings(): AppSettings { return storage.get<AppSettings>(STORAGE_KEYS.SETTINGS) || DEFAULT_SETTINGS; },
  saveSettings(settings: AppSettings): void { storage.set(STORAGE_KEYS.SETTINGS, settings); },
};

// ==================== Theme Service ====================
export const ThemeService = {
  getBoardThemes() { return BOARD_THEMES; },
  getPieceThemes() { return PIECE_THEMES; },
  getBoardTheme(id: string) { return getBoardTheme(id); },
  getPieceTheme(id: string) { return getPieceTheme(id); },
  canUseBoardTheme(id: string, isPremium: boolean) { const t = getBoardTheme(id); return canUseTheme(t, isPremium); },
  canUsePieceTheme(id: string, isPremium: boolean) { const t = getPieceTheme(id); return canUseTheme(t, isPremium); },
};
