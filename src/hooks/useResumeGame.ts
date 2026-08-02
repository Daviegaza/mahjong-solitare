import { useCallback, useEffect, useState } from 'react';
import {
  deleteSave as deleteActiveGameSave,
  hasActiveGame as hasStoredActiveGame,
  loadData,
  loadGame,
  removeData,
} from '@/engine/persistence';
import type { GameConfig, GameSession } from '@/types';

const ACTIVE_CONFIG_KEY = 'mahjong-solitaire:active-config';

/**
 * Resume support for a previously saved game. The session itself is read
 * through the engine's persistence layer (`loadGame`); the original
 * `GameConfig` is kept in a sidecar key so shuffle/hint limits survive a
 * reload. A save counts as "active" only while the session is playing or
 * paused.
 */
export function useResumeGame(): {
  hasActiveGame: boolean;
  savedSession: GameSession | null;
  resumeGame: () => GameConfig | null;
  deleteSave: () => void;
} {
  const [savedSession, setSavedSession] = useState<GameSession | null>(() =>
    hasStoredActiveGame() ? loadGame() : null,
  );

  const refresh = useCallback(() => {
    setSavedSession(hasStoredActiveGame() ? loadGame() : null);
  }, []);

  // Re-read when another tab writes to localStorage or the window regains focus.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && !event.key.includes('active-game')) return;
      refresh();
    };
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  const hasActiveGame = savedSession !== null;

  const resumeGame = useCallback((): GameConfig | null => {
    if (!savedSession) return null;
    // Restore the original config (preserving shuffle/hint limits) when
    // available; otherwise fall back to sensible defaults derived from the
    // session.
    const storedConfig = loadData<GameConfig | null>(ACTIVE_CONFIG_KEY, null);
    const config: GameConfig =
      storedConfig ??
      ({
        mode: savedSession.mode,
        layoutId: savedSession.layoutId,
        seed: savedSession.seed,
        shufflesAllowed: 2,
        hintsAllowed: 2,
        timeLimitMs: 0,
        timedScore: true,
        useTimer: true,
        bonusObjectives: [],
      } satisfies GameConfig);
    // The seed must always match the session it was created from.
    return { ...config, seed: savedSession.seed };
  }, [savedSession]);

  const deleteSave = useCallback(() => {
    deleteActiveGameSave();
    removeData(ACTIVE_CONFIG_KEY);
    setSavedSession(null);
  }, []);

  return { hasActiveGame, savedSession, resumeGame, deleteSave };
}
