// ─── Reward Application Helper ─────────────────────────────────────────────
// Applies a `Reward` to the player profile (coins, gems, xp, tokens, stars)
// and grants owned themes / tile sets through the inventory store. Level-ups
// are derived from the cumulative XP thresholds in `@/constants`.
//
// Kept in its own module so the inventory, progress, adventure and reward
// stores can all apply rewards without importing each other.

import { LEVELS } from '@/constants';
import type { Reward } from '@/types';
import { usePlayerStore } from './playerStore';
import { useInventoryStore } from './useInventoryStore';

/**
 * Applies every field of `reward` to the current player profile. Level is
 * recomputed from the cumulative XP thresholds; theme / tile set grants are
 * marked as purchased in the inventory store. Safe to call when no player
 * profile exists yet (it becomes a no-op).
 */
export function applyReward(reward: Reward): void {
  const player = usePlayerStore.getState().player;
  if (!player) return;

  if (reward.themeId) {
    useInventoryStore.getState().unlockTheme(reward.themeId);
  }
  if (reward.tileSetId) {
    useInventoryStore.getState().unlockTileSet(reward.tileSetId);
  }

  const xp = player.xp + (reward.xp ?? 0);
  let level = player.level;
  while (level < LEVELS.MAX_LEVEL && xp >= LEVELS.XP_THRESHOLDS[level]) {
    level += 1;
  }

  usePlayerStore.getState().updatePlayer({
    coins: player.coins + (reward.coins ?? 0),
    gems: player.gems + (reward.gems ?? 0),
    xp,
    level,
    hintTokens: player.hintTokens + (reward.hintTokens ?? 0),
    shuffleTokens: player.shuffleTokens + (reward.shuffleTokens ?? 0),
    stars: player.stars + (reward.stars ?? 0),
    avatarId: reward.avatarId ?? player.avatarId,
  });
}
