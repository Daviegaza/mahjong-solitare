// ─── Adventure Store ────────────────────────────────────────────────────────
// Adventure mode progression: regions and levels from `@/data/adventure`.
// Completing a level records stars / score / time, unlocks the next level,
// and completing a region unlocks the next region and its reward chest.

import { create } from 'zustand';
import { ADVENTURE_REGIONS } from '@/data/adventure';
import { loadData, saveData } from '@/engine/persistence';
import type { AdventureLevel, AdventureRegion, Reward } from '@/types';
import { applyReward } from './applyReward';
import { usePlayerStore } from './playerStore';

const ADVENTURE_KEY = 'mahjong-solitaire:adventure';

/** Deep copy of the catalog so store state never mutates the imported data. */
function cloneRegions(): AdventureRegion[] {
  return ADVENTURE_REGIONS.map((region) => ({
    ...region,
    levels: region.levels.map((level) => ({ ...level })),
    rewardChest: region.rewardChest ? { ...region.rewardChest } : null,
  }));
}

const initialRegions =
  typeof window === 'undefined' ? cloneRegions() : loadData<AdventureRegion[]>(ADVENTURE_KEY, cloneRegions());

/** What a completed adventure level reports back. */
export interface AdventureLevelResult {
  stars: number;
  score: number;
  timeMs: number;
}

interface AdventureState {
  regions: AdventureRegion[];

  /**
   * Records a level completion: updates stars / best score / best time,
   * unlocks the next level, and unlocks the next region when this one is
   * completed. Stars earned are added to the player profile.
   */
  completeLevel: (regionId: string, levelId: string, result: AdventureLevelResult) => void;
  /** Claims a completed region's reward chest. Returns the reward or null. */
  claimRegionChest: (regionId: string) => Reward | null;
  /** Restores the adventure map to its initial locked state. */
  resetProgress: () => void;
}

export const useAdventureStore = create<AdventureState>()((set, get) => ({
  regions: initialRegions,

  completeLevel: (regionId, levelId, result) => {
    const { regions } = get();
    const regionIndex = regions.findIndex((region) => region.id === regionId);
    if (regionIndex === -1) return;

    const region = regions[regionIndex];
    const levelIndex = region.levels.findIndex((level) => level.id === levelId);
    if (levelIndex === -1) return;

    const level = region.levels[levelIndex];
    if (!level.unlocked) return;

    const stars = Math.min(3, Math.max(0, Math.floor(result.stars)));
    const deltaStars = Math.max(0, stars - level.stars);
    const nextLevels = region.levels.map((candidate, index) => {
      if (index === levelIndex) {
        return {
          ...candidate,
          stars: Math.max(candidate.stars, stars),
          completed: true,
          unlocked: true,
          bestScore: Math.max(candidate.bestScore, result.score),
          bestTime:
            result.timeMs > 0
              ? candidate.bestTime === null
                ? result.timeMs
                : Math.min(candidate.bestTime, result.timeMs)
              : candidate.bestTime,
        };
      }
      return candidate;
    });

    // Unlock the next level in the region.
    if (levelIndex + 1 < nextLevels.length) {
      nextLevels[levelIndex + 1] = {
        ...nextLevels[levelIndex + 1],
        unlocked: true,
      };
    }

    const regionCompleted = nextLevels.every((candidate) => candidate.completed);
    const starsEarned = nextLevels.reduce((sum, candidate) => sum + candidate.stars, 0);
    const nextRegions = regions.map((candidate, index) => {
      if (index === regionIndex) {
        return {
          ...candidate,
          levels: nextLevels,
          completed: regionCompleted,
          starsEarned,
        };
      }
      return candidate;
    });

    // Unlock the next region when this one is fully completed.
    if (regionCompleted && regionIndex + 1 < nextRegions.length) {
      nextRegions[regionIndex + 1] = {
        ...nextRegions[regionIndex + 1],
        unlocked: true,
      };
    }

    // Stars are granted to the player once (delta only).
    if (deltaStars > 0) {
      const player = usePlayerStore.getState().player;
      if (player) {
        usePlayerStore.getState().updatePlayer({
          stars: player.stars + deltaStars,
        });
      }
    }

    saveData(ADVENTURE_KEY, nextRegions);
    set({ regions: nextRegions });
  },

  claimRegionChest: (regionId) => {
    const { regions } = get();
    const regionIndex = regions.findIndex((region) => region.id === regionId);
    if (regionIndex === -1) return null;

    const region = regions[regionIndex];
    if (!region.completed || !region.rewardChest || region.rewardChest.claimed) return null;

    const nextRegions = regions.map((candidate, index) =>
      index === regionIndex
        ? {
            ...candidate,
            rewardChest: candidate.rewardChest ? { ...candidate.rewardChest, claimed: true } : null,
          }
        : candidate,
    );

    applyReward(region.rewardChest.rewards);
    saveData(ADVENTURE_KEY, nextRegions);
    set({ regions: nextRegions });
    return region.rewardChest.rewards;
  },

  resetProgress: () => {
    const next = cloneRegions();
    saveData(ADVENTURE_KEY, next);
    set({ regions: next });
  },
}));
