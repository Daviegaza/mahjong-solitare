// ─── Save / Load System ──────────────────────────────────────────────────────
// localStorage-backed persistence with graceful error handling: corrupted or
// unavailable storage never throws — it returns null/defaults. Save data is
// versioned and migrated forward through MIGRATIONS.

import { CURRENT_SAVE_VERSION, type GameSession, type SaveData } from '@/types';

const SAVE_KEY = 'mahjong-solitaire:save';
const ACTIVE_GAME_KEY = 'mahjong-solitaire:active-game';

function isStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const probe = '__mahjong_storage_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

/** Serializes `data` to localStorage. Returns false on any failure. */
export function saveData<T>(key: string, data: T): boolean {
  try {
    if (!isStorageAvailable()) return false;
    window.localStorage.setItem(key, JSON.stringify(data));
    return true;
  } catch (error) {
    console.warn(`saveData: failed to write key "${key}"`, error);
    return false;
  }
}

/** Reads and parses `key` from localStorage, returning `defaultValue` on any failure. */
export function loadData<T>(key: string, defaultValue: T): T {
  try {
    if (!isStorageAvailable()) return defaultValue;
    const raw = window.localStorage.getItem(key);
    if (raw === null) return defaultValue;
    return JSON.parse(raw) as T;
  } catch (error) {
    console.warn(`loadData: failed to read key "${key}"`, error);
    return defaultValue;
  }
}

/** Removes `key` from localStorage. */
export function removeData(key: string): void {
  try {
    if (!isStorageAvailable()) return;
    window.localStorage.removeItem(key);
  } catch (error) {
    console.warn(`removeData: failed to remove key "${key}"`, error);
  }
}

function isValidGameSession(value: unknown): value is GameSession {
  if (typeof value !== 'object' || value === null) return false;
  const session = value as Record<string, unknown>;
  return (
    typeof session.id === 'string' &&
    typeof session.mode === 'string' &&
    typeof session.layoutId === 'string' &&
    typeof session.score === 'number' &&
    typeof session.seed === 'number' &&
    Array.isArray(session.tiles) &&
    session.tiles.length > 0
  );
}

/** Persists the active game session. Returns false on failure. */
export function saveGame(session: GameSession): boolean {
  return saveData(ACTIVE_GAME_KEY, session);
}

/** Loads the active game session, or null when absent/corrupted. */
export function loadGame(): GameSession | null {
  const session = loadData<unknown>(ACTIVE_GAME_KEY, null);
  if (session === null) return null;
  if (!isValidGameSession(session)) {
    console.warn('loadGame: stored session is corrupted; ignoring it');
    return null;
  }
  return session;
}

/** True when a valid active game exists in storage. */
export function hasActiveGame(): boolean {
  return loadGame() !== null;
}

/** Deletes the active game and the full save data. */
export function deleteSave(): void {
  removeData(ACTIVE_GAME_KEY);
  removeData(SAVE_KEY);
}

// ─── Versioning & Migration ──────────────────────────────────────────────────

/**
 * Migration steps indexed by the source version. A migration at index N
 * upgrades a save of version N+1 to version N+2. The current version (1)
 * needs no migrations yet; new steps are appended here.
 */
const SAVE_MIGRATIONS: Array<(data: SaveData) => SaveData> = [];

/**
 * Brings a save forward to CURRENT_SAVE_VERSION by running every pending
 * migration. Saves at or above the current version are returned unchanged.
 */
export function migrateSave(data: SaveData): SaveData {
  let current: SaveData = { ...data };
  if (typeof current.version !== 'number' || current.version < 1) {
    current.version = 1;
  }

  while (current.version < CURRENT_SAVE_VERSION) {
    const migration = SAVE_MIGRATIONS[current.version - 1];
    if (migration) current = migration(current);
    current.version += 1;
  }

  return current;
}

/**
 * Validates that a loaded save has the expected overall shape. Structural
 * only — it does not deep-validate every nested field.
 */
export function validateSaveIntegrity(data: SaveData): boolean {
  if (typeof data !== 'object' || data === null) return false;
  if (typeof data.version !== 'number' || data.version < 1) return false;

  if (!data.player || typeof data.player.id !== 'string' || typeof data.player.name !== 'string') {
    return false;
  }
  if (typeof data.settings !== 'object' || data.settings === null) return false;
  if (typeof data.statistics !== 'object' || data.statistics === null) return false;

  if (!Array.isArray(data.matchHistory)) return false;
  if (!Array.isArray(data.themes)) return false;
  if (!Array.isArray(data.tileSets)) return false;
  if (!Array.isArray(data.missions)) return false;
  if (!Array.isArray(data.achievements)) return false;
  if (!Array.isArray(data.adventureRegions)) return false;
  if (!Array.isArray(data.dailyChallenges)) return false;
  if (!Array.isArray(data.dailyRewardsClaimed)) return false;

  if (data.activeGame !== null && typeof data.activeGame !== 'object') return false;

  return true;
}
