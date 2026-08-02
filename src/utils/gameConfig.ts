// ─── Game Config Builder ─────────────────────────────────────────────────────
// Builds a `GameConfig` for a mode with sensible per-mode defaults. Used by
// the mode-select and layout-select pages before starting a game through the
// store (`startGame`). `layoutId` may be empty (resolved by the caller) and
// `timeLimitMs` overrides the Time Attack limit or enables a timed classic
// round.

import { GAME } from '@/constants';
import type { GameConfig, GameMode } from '@/types';

export function buildGameConfig(
  mode: GameMode,
  layoutId?: string,
  seed?: number,
  timeLimitMs?: number,
): GameConfig {
  const base: GameConfig = {
    mode,
    layoutId: layoutId ?? '',
    seed,
    shufflesAllowed: GAME.DEFAULT_SHUFFLES,
    hintsAllowed: GAME.DEFAULT_HINTS,
    timeLimitMs: 0,
    timedScore: false,
    useTimer: false,
    bonusObjectives: [],
  };

  switch (mode) {
    case 'time-attack':
      return {
        ...base,
        shufflesAllowed: 2,
        hintsAllowed: 2,
        timeLimitMs: timeLimitMs ?? GAME.TIME_ATTACK_LIMIT_MS,
        timedScore: true,
        useTimer: true,
      };
    case 'zen':
      // No pressure: effectively unlimited hints and shuffles, no timer.
      return {
        ...base,
        shufflesAllowed: GAME.ZEN.SHUFFLES,
        hintsAllowed: GAME.ZEN.HINTS,
        timeLimitMs: 0,
        timedScore: false,
        useTimer: false,
      };
    case 'limited-shuffle':
      return {
        ...base,
        shufflesAllowed: 3,
        hintsAllowed: GAME.DEFAULT_HINTS,
        bonusObjectives: [
          {
            type: 'limited-shuffles',
            target: 3,
            description: 'Clear the board using no more than 3 shuffles',
          },
        ],
      };
    case 'memory':
      return {
        ...base,
        shufflesAllowed: GAME.DEFAULT_SHUFFLES,
        hintsAllowed: 2,
        timeLimitMs: 0,
        timedScore: false,
        useTimer: false,
      };
    case 'daily-challenge':
      return {
        ...base,
        shufflesAllowed: 2,
        hintsAllowed: 2,
        timeLimitMs: 0,
        timedScore: true,
        useTimer: true,
      };
    case 'classic':
      // Classic can be untimed (default) or timed when a limit is provided.
      return timeLimitMs && timeLimitMs > 0
        ? { ...base, timeLimitMs, timedScore: true, useTimer: true }
        : base;
    case 'quick-play':
    case 'adventure':
    default:
      return base;
  }
}
