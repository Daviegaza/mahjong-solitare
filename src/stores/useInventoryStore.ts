// ─── Inventory Store ────────────────────────────────────────────────────────
// Theme and tile set catalog with purchase / equip functionality. The
// catalogs come from `@/data/themes` and `@/data/tiles`; ownership and the
// equipped selections are persisted to localStorage. Purchases are paid for
// with the player's coins/gems through the player store.

import { create } from 'zustand';
import { THEMES } from '@/data/themes';
import { TILE_SETS } from '@/data/tiles';
import { loadData, saveData } from '@/engine/persistence';
import type { Theme, TileSet } from '@/types';
import { usePlayerStore } from './playerStore';

const THEMES_KEY = 'mahjong-solitaire:themes';
const TILE_SETS_KEY = 'mahjong-solitaire:tile-sets';

const initialThemes =
  typeof window === 'undefined' ? THEMES : loadData<Theme[]>(THEMES_KEY, THEMES);
const initialTileSets =
  typeof window === 'undefined' ? TILE_SETS : loadData<TileSet[]>(TILE_SETS_KEY, TILE_SETS);

interface InventoryState {
  themes: Theme[];
  tileSets: TileSet[];

  /** Buys a theme for coins/gems. Returns false when unaffordable or already owned. */
  purchaseTheme: (id: string) => boolean;
  /** Buys a tile set for coins/gems. Returns false when unaffordable or already owned. */
  purchaseTileSet: (id: string) => boolean;
  /** Equips a purchased theme (unequips the rest). */
  equipTheme: (id: string) => void;
  /** Equips a purchased tile set (unequips the rest). */
  equipTileSet: (id: string) => void;
  /** Grants a theme without cost (used by rewards / progression). */
  unlockTheme: (id: string) => boolean;
  /** Grants a tile set without cost (used by rewards / progression). */
  unlockTileSet: (id: string) => boolean;
  isThemeOwned: (id: string) => boolean;
  isTileSetOwned: (id: string) => boolean;
}

export const useInventoryStore = create<InventoryState>()((set, get) => ({
  themes: initialThemes,
  tileSets: initialTileSets,

  purchaseTheme: (id) => {
    const { themes } = get();
    const theme = themes.find((candidate) => candidate.id === id);
    if (!theme || theme.purchased) return false;

    const player = usePlayerStore.getState().player;
    if (!player || player.level < theme.unlockLevel) return false;

    const coins = theme.price.coins ?? 0;
    const gems = theme.price.gems ?? 0;
    if (player.coins < coins || player.gems < gems) return false;

    usePlayerStore
      .getState()
      .updatePlayer({ coins: player.coins - coins, gems: player.gems - gems });

    const next = themes.map((candidate) =>
      candidate.id === id ? { ...candidate, purchased: true } : candidate,
    );
    saveData(THEMES_KEY, next);
    set({ themes: next });
    return true;
  },

  purchaseTileSet: (id) => {
    const { tileSets } = get();
    const tileSet = tileSets.find((candidate) => candidate.id === id);
    if (!tileSet || tileSet.purchased) return false;

    const player = usePlayerStore.getState().player;
    if (!player || player.level < tileSet.unlockLevel) return false;

    const coins = tileSet.price.coins ?? 0;
    const gems = tileSet.price.gems ?? 0;
    if (player.coins < coins || player.gems < gems) return false;

    usePlayerStore
      .getState()
      .updatePlayer({ coins: player.coins - coins, gems: player.gems - gems });

    const next = tileSets.map((candidate) =>
      candidate.id === id ? { ...candidate, purchased: true } : candidate,
    );
    saveData(TILE_SETS_KEY, next);
    set({ tileSets: next });
    return true;
  },

  equipTheme: (id) => {
    const { themes } = get();
    const theme = themes.find((candidate) => candidate.id === id);
    if (!theme || !theme.purchased) return;

    const next = themes.map((candidate) => ({
      ...candidate,
      equipped: candidate.id === id,
    }));
    saveData(THEMES_KEY, next);
    set({ themes: next });

    const player = usePlayerStore.getState().player;
    if (player) {
      usePlayerStore.getState().updatePlayer({ equippedThemeId: id });
    }
  },

  equipTileSet: (id) => {
    const { tileSets } = get();
    const tileSet = tileSets.find((candidate) => candidate.id === id);
    if (!tileSet || !tileSet.purchased) return;

    const next = tileSets.map((candidate) => ({
      ...candidate,
      equipped: candidate.id === id,
    }));
    saveData(TILE_SETS_KEY, next);
    set({ tileSets: next });

    const player = usePlayerStore.getState().player;
    if (player) {
      usePlayerStore.getState().updatePlayer({ equippedTileSetId: id });
    }
  },

  unlockTheme: (id) => {
    const { themes } = get();
    if (themes.some((candidate) => candidate.id === id && candidate.purchased)) return false;
    const next = themes.map((candidate) =>
      candidate.id === id ? { ...candidate, purchased: true } : candidate,
    );
    saveData(THEMES_KEY, next);
    set({ themes: next });
    return true;
  },

  unlockTileSet: (id) => {
    const { tileSets } = get();
    if (tileSets.some((candidate) => candidate.id === id && candidate.purchased)) return false;
    const next = tileSets.map((candidate) =>
      candidate.id === id ? { ...candidate, purchased: true } : candidate,
    );
    saveData(TILE_SETS_KEY, next);
    set({ tileSets: next });
    return true;
  },

  isThemeOwned: (id) => {
    const theme = get().themes.find((candidate) => candidate.id === id);
    return theme?.purchased ?? false;
  },

  isTileSetOwned: (id) => {
    const tileSet = get().tileSets.find((candidate) => candidate.id === id);
    return tileSet?.purchased ?? false;
  },
}));
