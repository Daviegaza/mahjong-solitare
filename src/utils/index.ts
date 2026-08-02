// ─── Utility Functions ─────────────────────────────────────────────────────
// Framework-agnostic helpers shared across the game: ids, formatting,
// math, randomness (including deterministic RNG), dates, collections and
// board-geometry utilities.

import { LEVELS } from '@/constants';
import type { TilePosition } from '@/types';

// ─── Identity ──────────────────────────────────────────────────────────────

/**
 * Returns a unique ID. Uses `crypto.randomUUID` when available and falls
 * back to a timestamp + random-suffix scheme in older environments.
 */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// ─── Formatting ────────────────────────────────────────────────────────────

/** Formats a number with locale-aware separators (e.g. 1,234,567). */
export function formatNumber(n: number): string {
  return n.toLocaleString();
}

/**
 * Formats a millisecond duration as `MM:SS` (e.g. 65_000 -> "01:05").
 * Durations of one hour or more are formatted as `HH:MM:SS`. Negative
 * values are clamped to zero.
 */
export function formatTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

// ─── Math ──────────────────────────────────────────────────────────────────

/** Clamps `value` into the inclusive range [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/** Linear interpolation between `a` and `b` at parameter `t` (0..1). */
export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

// ─── Randomness ────────────────────────────────────────────────────────────

/**
 * Returns a new array with the elements of `arr` in random order (Fisher-
 * Yates). The input array is not mutated. Pass `random` to use a seeded
 * generator for deterministic results.
 */
export function shuffleArray<T>(arr: T[], random: () => number = Math.random): T[] {
  const result = [...arr];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = result[i];
    result[i] = result[j];
    result[j] = tmp;
  }
  return result;
}

/**
 * Creates a deterministic pseudo-random number generator (mulberry32) from
 * `seed`. The returned function produces values in [0, 1) and yields the
 * same sequence for the same seed on every run.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

// ─── Dates ─────────────────────────────────────────────────────────────────

/** FNV-1a 32-bit string hash, used for deterministic seeds. */
function hashString(value: string): number {
  let hash = 2_166_136_261; // FNV-1a 32-bit offset basis
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16_777_619);
  }
  return hash >>> 0;
}

/**
 * A deterministic seed for the current local day, so every player sees the
 * same board for the same date on their own device.
 */
export function getDailySeed(): number {
  return hashString(getDateString());
}

/** True when `date` (YYYY-MM-DD) is the current local day. */
export function isToday(date: string): boolean {
  return date === getDateString();
}

/** Formats `date` as `YYYY-MM-DD` in the local timezone. */
export function getDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Whole days between two `YYYY-MM-DD` dates, as `d2 - d1` (negative when
 * `d2` is earlier). Dates are compared in UTC so DST transitions never
 * produce fractional results.
 */
export function daysBetween(d1: string, d2: string): number {
  const parseDate = (value: string): number => {
    const [year, month, day] = value.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  const msPerDay = 86_400_000;
  return Math.round((parseDate(d2) - parseDate(d1)) / msPerDay);
}

// ─── Progression ───────────────────────────────────────────────────────────

/**
 * Cumulative XP required to reach `level` (level 1 requires 0 XP). Levels
 * outside 1..LEVELS.MAX_LEVEL are clamped.
 */
export function xpForLevel(level: number): number {
  const clampedLevel = clamp(Math.floor(level), 1, LEVELS.MAX_LEVEL);
  return LEVELS.XP_THRESHOLDS[clampedLevel - 1];
}

// ─── Functions ─────────────────────────────────────────────────────────────

/**
 * Returns a debounced version of `fn` that defers execution until `ms`
 * milliseconds have passed without another call. The returned function's
 * return value is always `void`.
 */
export function debounce<Args extends unknown[]>(
  fn: (...args: Args) => void,
  ms: number,
): (...args: Args) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  return (...args: Args): void => {
    if (timeoutId !== null) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      timeoutId = null;
      fn(...args);
    }, ms);
  };
}

// ─── Collections ───────────────────────────────────────────────────────────

/**
 * Groups the elements of `arr` into a record keyed by `String(item[key])`.
 * Items whose key value is `undefined` or `null` are grouped under the
 * strings "undefined" / "null" respectively.
 */
export function groupBy<T>(arr: T[], key: keyof T): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const item of arr) {
    const groupKey = String(item[key]);
    if (!groups[groupKey]) {
      groups[groupKey] = [];
    }
    groups[groupKey].push(item);
  }
  return groups;
}

interface GlobalWithStructuredClone {
  structuredClone?: <T>(value: T) => T;
}

/**
 * Deep-clones `obj`. Uses the native `structuredClone` when available (it
 * preserves `Date`, `Map`, `Set`, typed arrays, etc.) and falls back to a
 * JSON round-trip, which drops functions, `undefined` values and symbols.
 */
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  const globalWithClone = globalThis as GlobalWithStructuredClone;
  if (typeof globalWithClone.structuredClone === 'function') {
    return globalWithClone.structuredClone(obj);
  }
  return JSON.parse(JSON.stringify(obj)) as T;
}

// ─── Board Geometry ────────────────────────────────────────────────────────

/**
 * True when `pos` holds finite coordinates and sits on or above the
 * ground layer (z >= 0).
 */
export function isValidPosition(pos: TilePosition): boolean {
  return Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z) && pos.z >= 0;
}

/** Axis-aligned bounds of a set of tile positions. */
export interface BoardBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  width: number;
  height: number;
}

/**
 * Computes the bounding box of `positions` from their x/y coordinates.
 * Returns a zero-size box for an empty array. Useful for centering and
 * auto-zooming the board in the viewport.
 */
export function calculateBoardBounds(positions: TilePosition[]): BoardBounds {
  if (positions.length === 0) {
    return { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0 };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const position of positions) {
    minX = Math.min(minX, position.x);
    maxX = Math.max(maxX, position.x);
    minY = Math.min(minY, position.y);
    maxY = Math.max(maxY, position.y);
  }
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}
