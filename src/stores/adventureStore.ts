import { create } from 'zustand';
import type { AdventureRegion } from '@/types';
import { ADVENTURE_REGIONS } from '@/data/adventure';
import { loadData, saveData } from '@/engine/persistence';

const KEY = 'mahjong-solitaire:adventure';

interface AdventureState {
  regions: AdventureRegion[];
  completeLevel: (regionId: string, levelId: string, stars: number, score: number, timeMs: number) => void;
  loadAdventure: () => void;
}

export const useAdventureStore = create<AdventureState>()((set, get) => ({
  regions: typeof window !== 'undefined' ? loadData<AdventureRegion[]>(KEY, ADVENTURE_REGIONS) : ADVENTURE_REGIONS,

  completeLevel: (regionId, levelId, stars, score, timeMs) => {
    const regions = get().regions.map(region => {
      if (region.id !== regionId) return region;
      const levels = region.levels.map(level => {
        if (level.id !== levelId) return level;
        return { ...level, completed: true, stars: Math.max(level.stars, stars), bestScore: Math.max(level.bestScore, score), bestTime: level.bestTime ? Math.min(level.bestTime!, timeMs) : timeMs };
      });
      return { ...region, levels };
    });
    saveData(KEY, regions);
    set({ regions });
  },

  loadAdventure: () => {
    set({ regions: loadData<AdventureRegion[]>(KEY, ADVENTURE_REGIONS) });
  },
}));
