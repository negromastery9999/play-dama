export enum PieceType {
  EMPTY = 0,
  PLAYER1 = 1,
  PLAYER2 = 2,
  KING1 = 3,
  KING2 = 4,
}

export enum Player {
  ONE = 1,
  TWO = 2,
}

export enum GameStatus {
  PLAYING = 'playing',
  WON = 'won',
  DRAW = 'draw',
}

export enum GameMode {
  RANKED = 'ranked',
  NORMAL = 'normal',
  BOT = 'bot',
}

export enum GameVariant {
  CLASSIC = 'classic',
  REVERSE = 'reverse',
}

export enum BotDifficulty {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export interface Position {
  row: number;
  col: number;
}

export interface Move {
  from: Position;
  to: Position;
  captures: Position[];
  path: Position[];
  isPromotion: boolean;
}

export interface GameState {
  board: PieceType[][];
  currentPlayer: Player;
  moves: Move[];
  status: GameStatus;
  winner?: Player;
  capturedByPlayer1: number;
  capturedByPlayer2: number;
  moveCount: number;
  lastMove?: Move;
  halfMoveClock: number;
  positionHistory: string[];
  variant: GameVariant;
}

export interface GameSession {
  id: string;
  mode: GameMode;
  variant: GameVariant;
  player1: PlayerInfo;
  player2: PlayerInfo;
  state: GameState;
  startTime: number;
  endTime?: number;
  winner?: Player;
  ratingChange?: { player1: number; player2: number };
}

export interface PlayerInfo {
  uid: string;
  username: string;
  avatar: string;
  rating: number;
  country: string;
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  avatar: string;
  rating: number;
  highestRating: number;
  wins: number;
  losses: number;
  draws: number;
  totalGames: number;
  winRate: number;
  currentStreak: number;
  bestStreak: number;
  dateJoined: string;
  lastOnline: string;
  country: string;
  theme: ThemeMode;
  isPremium: boolean;
  boardThemeId: string;
  pieceThemeId: string;
}

export enum ThemeMode {
  LIGHT = 'light',
  DARK = 'dark',
  AUTO = 'auto',
}

export enum Page {
  HOME = 'home',
  PLAY = 'play',
  DASHBOARD = 'dashboard',
  PROFILE = 'profile',
  LEADERBOARD = 'leaderboard',
  SETTINGS = 'settings',
  GAME = 'game',
  STORE = 'store',
}

export interface BoardThemeDefinition {
  id: string;
  name: string;
  lightSquare: string;
  darkSquare: string;
  selectedSquare: string;
  lastMoveLight: string;
  lastMoveDark: string;
  validMoveColor: string;
  captureColor: string;
  borderColor: string;
  isPremium: boolean;
  previewGradient: string;
}

export interface PieceThemeDefinition {
  id: string;
  name: string;
  isPremium: boolean;
  style: 'wooden' | 'flat' | 'glass';
}

export interface Notification {
  id: string;
  type: 'game_found' | 'opponent_disconnected' | 'match_completed' | 'rating_changed' | 'info';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

export interface LeaderboardEntry {
  rank: number;
  uid: string;
  username: string;
  avatar: string;
  rating: number;
  country: string;
  wins: number;
  losses: number;
  draws: number;
  winRate: number;
}

export interface MatchHistoryEntry {
  id: string;
  opponentUsername: string;
  opponentAvatar: string;
  opponentRating: number;
  date: string;
  mode: GameMode;
  variant: GameVariant;
  result: 'win' | 'loss' | 'draw';
  ratingChange: number;
  moves: number;
  duration: number;
}

export interface SoundSettings {
  moveSound: boolean;
  captureSound: boolean;
  victorySound: boolean;
  defeatSound: boolean;
  notificationSound: boolean;
  volume: number;
}

export interface AppSettings {
  theme: ThemeMode;
  sound: SoundSettings;
  showLegalMoves: boolean;
  showLastMove: boolean;
  boardFlipped: boolean;
  animationsEnabled: boolean;
  boardThemeId: string;
  pieceThemeId: string;
  highlightStyle: 'dot' | 'ring' | 'glow';
  moveAnimationSpeed: number;
  animationQuality: 'low' | 'medium' | 'high';
}

export type RatingTier = 'beginner' | 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond' | 'master';

export function getRatingTier(rating: number): RatingTier {
  if (rating >= 2300) return 'master';
  if (rating >= 2000) return 'diamond';
  if (rating >= 1700) return 'platinum';
  if (rating >= 1400) return 'gold';
  if (rating >= 1100) return 'silver';
  if (rating >= 800) return 'bronze';
  return 'beginner';
}

export function getRatingTierColor(tier: RatingTier): string {
  switch (tier) {
    case 'master': return '#ff6b6b';
    case 'diamond': return '#b9f2ff';
    case 'platinum': return '#e5e4e2';
    case 'gold': return '#ffd700';
    case 'silver': return '#c0c0c0';
    case 'bronze': return '#cd7f32';
    case 'beginner': return '#a0522d';
  }
}

export function getRatingTierLabel(tier: RatingTier): string {
  switch (tier) {
    case 'master': return 'Master';
    case 'diamond': return 'Diamond';
    case 'platinum': return 'Platinum';
    case 'gold': return 'Gold';
    case 'silver': return 'Silver';
    case 'bronze': return 'Bronze';
    case 'beginner': return 'Beginner';
  }
}

export function posEqual(a: Position, b: Position): boolean {
  return a.row === b.row && a.col === b.col;
}
