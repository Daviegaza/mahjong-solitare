// ─── Inventory Store ──────────────────────────────────────────────────────────
// Themes and tile sets: purchasing, equipping and unlock checks. The player
// store is the single source of truth for ownership state (it persists the
// collections under `mahjong-solitaire:shop-collections`); this store mirrors
// that state and exposes the spec'd inventory API on top of it, so both
// surfaces stay in sync.

import { create } from 'zustand';
import type { Theme, TileSet } from '@/types';
import { applyThemeCss, DEFAULT_THEME_ID } from '@/data/themes';
import { DEFAULT_TILE_SET_ID } from '@/data/tiles';
import { loadData, saveData } from '@/engine/persistence';
import { usePlayerStore } from './playerStore';

const SHOP_KEY = 'mahjong-solitaire:shop-collections';

export interface InventoryState {
  themes: Theme[];
  tileSets: TileSet[];
  /** Purchases a theme (charges its price). Returns whether the purchase happened. */
  purchaseTheme: (themeId: string) => boolean;
  /** Purchases a tile set (charges its price). Returns whether the purchase happened. */
  purchaseTileSet: (tileSetId: string) => boolean;
  /** Equips a theme if it is unlocked. */
  equipTheme: (themeId: string) => void;
  /** Equips a tile set if it is unlocked. */
  equipTileSet: (tileSetId: string) => void;
  /** True when the theme is purchased or the player's level unlocks it. */
  isThemeUnlocked: (themeId: string) => boolean;
  /** True when the tile set is purchased or the player's level unlocks it. */
  isTileSetUnlocked: (tileSetId: string) => boolean;
  /** Unlocks a theme without charging (used by rewards). */
  unlockTheme: (themeId: string) => void;
  /** Unlocks a tile set without charging (used by rewards). */
  unlockTileSet: (tileSetId: string) => void;
  loadInventory: () => void;
  saveInventory: () => void;
}

/** Copies the player store's collections into this store's state. */
function sync(): Pick<InventoryState, 'themes' | 'tileSets'> {
  const { themes, tileSets } = usePlayerStore.getState();
  return { themes: [...themes], tileSets: [...tileSets] };
}

export const useInventoryStore = create<InventoryState>()((set, get) => ({
  ...sync(),

  purchaseTheme: (themeId) => {
    const ok = usePlayerStore.getState().purchaseTheme(themeId);
    if (ok) set(sync());
    return ok;
  },

  purchaseTileSet: (tileSetId) => {
    const ok = usePlayerStore.getState().purchaseTileSet(tileSetId);
    if (ok) set(sync());
    return ok;
  },

  equipTheme: (themeId) => {
    const playerApi = usePlayerStore.getState();
    const theme = playerApi.themes.find((t) => t.id === themeId);
    if (!theme) return;

    if (theme.purchased) {
      playerApi.equipTheme(themeId);
    } else if (get().isThemeUnlocked(themeId)) {
      // Level-unlocked but not purchased: equip directly.
      usePlayerStore.setState((state) => ({
        themes: state.themes.map((t) => ({ ...t, equipped: t.id === themeId })),
      }));
      playerApi.setEquippedTheme(themeId);
      applyThemeCss(theme);
      saveData(SHOP_KEY, { themes: usePlayerStore.getState().themes, tileSets: usePlayerStore.getState().tileSets });
    }
    set(sync());
  },

  equipTileSet: (tileSetId) => {
    const playerApi = usePlayerStore.getState();
    const tileSet = playerApi.tileSets.find((t) => t.id === tileSetId);
    if (!tileSet) return;

    if (tileSet.purchased) {
      playerApi.equipTileSet(tileSetId);
    } else if (get().isTileSetUnlocked(tileSetId)) {
      // Level-unlocked but not purchased: equip directly.
      usePlayerStore.setState((state) => ({
        tileSets: state.tileSets.map((t) => ({ ...t, equipped: t.id === tileSetId })),
      }));
      playerApi.setEquippedTileSet(tileSetId);
      saveData(SHOP_KEY, { themes: usePlayerStore.getState().themes, tileSets: usePlayerStore.getState().tileSets });
    }
    set(sync());
  },

  isThemeUnlocked: (themeId) => {
    const theme = usePlayerStore.getState().themes.find((t) => t.id === themeId);
    if (!theme) return false;
    const playerLevel = usePlayerStore.getState().player?.level ?? 1;
    return theme.purchased || playerLevel >= theme.unlockLevel;
  },

  isTileSetUnlocked: (tileSetId) => {
    const tileSet = usePlayerStore.getState().tileSets.find((t) => t.id === tileSetId);
    if (!tileSet) return false;
    const playerLevel = usePlayerStore.getState().player?.level ?? 1;
    return tileSet.purchased || playerLevel >= tileSet.unlockLevel;
  },

  unlockTheme: (themeId) => {
    const playerApi = usePlayerStore.getState();
    const theme = playerApi.themes.find((t) => t.id === themeId);
    if (!theme || theme.purchased) return;
    usePlayerStore.setState((state) => ({
      themes: state.themes.map((t) => (t.id === themeId ? { ...t, purchased: true } : t)),
    }));
    saveData(SHOP_KEY, { themes: usePlayerStore.getState().themes, tileSets: usePlayerStore.getState().tileSets });
    set(sync());
  },

  unlockTileSet: (tileSetId) => {
    const playerApi = usePlayerStore.getState();
    const tileSet = playerApi.tileSets.find((t) => t.id === tileSetId);
    if (!tileSet || tileSet.purchased) return;
    usePlayerStore.setState((state) => ({
      tileSets: state.tileSets.map((t) => (t.id === tileSetId ? { ...t, purchased: true } : t)),
    }));
    saveData(SHOP_KEY, { themes: usePlayerStore.getState().themes, tileSets: usePlayerStore.getState().tileSets });
    set(sync());
  },

  loadInventory: () => {
    // Ownership is hydrated by the player store; mirror it here.
    set(sync());
  },

  saveInventory: () => {
    const { themes, tileSets } = get();
    saveData(SHOP_KEY, { themes, tileSets });
  },
}));

// Re-export the catalog ids for convenience.
export { DEFAULT_THEME_ID, DEFAULT_TILE_SET_ID };

// Mirror ownership state whenever the player store is hydrated.
usePlayerStore.getState().hydrate();
useInventoryStore.getState().loadInventory();

// Keep the mirror in sync when the player store changes ownership state.
const playerStore = usePlayerStore;
playerStore.subscribe((state) => {
  useInventoryStore.getState().loadInventory();
});
