/**
 * Elo Rating System
 * Implements the standard Elo algorithm with K-factor adjustments
 */

const K_FACTOR_DEFAULT = 32;
const K_FACTOR_LOW_RATING = 40; // For ratings below 1000
const K_FACTOR_HIGH_GAMES = 20; // For players with 30+ games
const PROVISIONAL_GAMES = 30;
const INITIAL_RATING = 1000;

export function calculateExpectedScore(ratingA: number, ratingB: number): number {
  return 1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));
}

export function calculateNewRatings(
  ratingA: number,
  ratingB: number,
  resultA: 1 | 0.5 | 0,
  gamesPlayedA: number,
  gamesPlayedB: number
): { newRatingA: number; newRatingB: number; changeA: number; changeB: number } {
  const kA = getKFactor(ratingA, gamesPlayedA);
  const kB = getKFactor(ratingB, gamesPlayedB);
  const expectedA = calculateExpectedScore(ratingA, ratingB);
  const expectedB = 1 - expectedA;
  const resultB = 1 - resultA;

  const changeA = Math.round(kA * (resultA - expectedA));
  const changeB = Math.round(kB * (resultB - expectedB));

  const newRatingA = Math.max(100, ratingA + changeA);
  const newRatingB = Math.max(100, ratingB + changeB);

  return {
    newRatingA,
    newRatingB,
    changeA: newRatingA - ratingA,
    changeB: newRatingB - ratingB,
  };
}

export function getKFactor(rating: number, gamesPlayed: number): number {
  if (gamesPlayed < PROVISIONAL_GAMES) return K_FACTOR_LOW_RATING;
  if (rating >= 2400) return K_FACTOR_HIGH_GAMES;
  if (gamesPlayed >= 30) return K_FACTOR_HIGH_GAMES;
  return K_FACTOR_DEFAULT;
}

export function getInitialRating(): number {
  return INITIAL_RATING;
}

export function getRatingColor(rating: number): string {
  if (rating >= 2300) return '#ff6b6b';
  if (rating >= 2000) return '#b9f2ff';
  if (rating >= 1700) return '#e5e4e2';
  if (rating >= 1400) return '#ffd700';
  if (rating >= 1100) return '#c0c0c0';
  if (rating >= 800) return '#cd7f32';
  return '#a0522d';
}

export function formatRatingChange(change: number): string {
  if (change > 0) return `+${change}`;
  return `${change}`;
}

export function getMatchmakingRatingRange(rating: number, waitTimeSeconds: number): { min: number; max: number } {
  // Start with ±20 rating, expand by 5 every 5 seconds
  const baseRange = 20;
  const expansion = Math.floor(waitTimeSeconds / 5) * 5;
  const maxRange = 500; // Never match beyond ±500
  const range = Math.min(baseRange + expansion, maxRange);
  return { min: rating - range, max: rating + range };
}
