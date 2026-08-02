// ─── Result Screen Helpers ──────────────────────────────────────────────────
// Shared helpers for the victory / results surfaces (WinModal, ResultsCard):
// score count-up animation, star rating and performance badges.

import { useEffect, useState } from 'react';
import type { GameSession } from '@/types';

/**
 * Animates a number from 0 to `target` with an ease-out curve, driven by
 * `requestAnimationFrame`. When `active` is false the value jumps straight to
 * `target` (used while a modal is closed, and when reduced motion is on).
 */
export function useCountUp(target: number, active = true, durationMs = 1200): number {
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!active) {
      setValue(target);
      return undefined;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active, durationMs]);

  return value;
}

/**
 * Par time per matched pair (ms). A clear at or faster than
 * `pairs * PAR_MS_PER_PAIR` earns the "Fast Clear" badge.
 */
export const PAR_MS_PER_PAIR = 3_500;

export interface ResultBadge {
  id: string;
  label: string;
}

/**
 * Performance badges earned by the player's clean play, mirroring the
 * scoring module's no-hint / no-shuffle / perfect-game bonuses.
 */
export function getResultBadges(session: GameSession, elapsedMs: number): ResultBadge[] {
  const badges: ResultBadge[] = [];
  if (session.hintsUsed === 0) badges.push({ id: 'no-hint', label: 'No Hints' });
  if (session.shufflesUsed === 0) badges.push({ id: 'no-shuffle', label: 'No Shuffle' });
  if (session.hintsUsed === 0 && session.shufflesUsed === 0 && session.undosUsed === 0) {
    badges.push({ id: 'perfect', label: 'Perfect Game' });
  }
  if (elapsedMs > 0 && session.totalPairs > 0 && elapsedMs <= session.totalPairs * PAR_MS_PER_PAIR) {
    badges.push({ id: 'fast-clear', label: 'Fast Clear' });
  }
  if (session.combo.count >= 5) badges.push({ id: 'combo-master', label: 'Combo Master' });
  return badges;
}

/**
 * Stars earned for a cleared board (1-3), driven by clean play:
 * - 1 star: the board was cleared.
 * - 2 stars: cleared without using hints.
 * - 3 stars: cleared without hints or shuffles.
 */
export function computeStars(session: GameSession): number {
  let stars = 1;
  if (session.hintsUsed === 0) stars += 1;
  if (session.hintsUsed === 0 && session.shufflesUsed === 0) stars += 1;
  return Math.min(3, stars);
}
