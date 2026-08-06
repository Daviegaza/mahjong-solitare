// ─── Player Store ─────────────────────────────────────────────────────────────
// Zustand store for the player profile, onboarding progress and shop ownership
// (themes + tile sets). Persists to localStorage through the engine's
// persistence helpers so the profile, onboarding state and purchases survive
// reloads.

import { create } from 'zustand';
import type { PlayerProfile, Theme, TileSet } from '@/types';
import { loadData, removeData, saveData } from '@/engine/persistence';
import { DEFAULT_THEME_ID, THEMES, applyThemeCss } from '@/data/themes';
import { DEFAULT_TILE_SET_ID, TILE_SETS, applyTileSetCss } from '@/data/tiles';
import { BOOSTER_CASH_IN, LEVELS, XP } from '@/constants';
import { xpForLevel } from '@/utils';
import { createDefaultPlayer } from '@/data/mock/player';

const PLAYER_KEY = 'mahjong-solitaire:player';
const ONBOARDING_KEY = 'mahjong-solitaire:onboarding';
const SAVE_KEY = 'mahjong-solitaire:save';
const SHOP_KEY = 'mahjong-solitaire:shop-collections';

/** Reads the stored player, falling back to a profile embedded in a full save. */
function loadStoredPlayer(): PlayerProfile | null {
  const player = loadData<PlayerProfile | null>(PLAYER_KEY, null);
  if (player && typeof player.id === 'string' && typeof player.name === 'string') {
    return player;
  }
  const save = loadData<{ player?: PlayerProfile } | null>(SAVE_KEY, null);
  if (save && save.player && typeof save.player.id === 'string') {
    return save.player;
  }
  return null;
}

const initialPlayer = typeof window === 'undefined' ? null : loadStoredPlayer();
const initialOnboarding =
  typeof window === 'undefined'
    ? false
    : initialPlayer !== null
      ? initialPlayer.onboardingCompleted
      : loadData<boolean>(ONBOARDING_KEY, false);

// ─── Shop collections (themes + tile sets) ───────────────────────────────────

interface ShopCollections {
  themes: Theme[];
  tileSets: TileSet[];
}

/** Merges the stored ownership flags back onto the fresh catalog. */
function mergeThemes(catalog: Theme[], stored: Theme[] | undefined): Theme[] {
  if (!Array.isArray(stored) || stored.length === 0) return catalog;
  const storedById = new Map(stored.map((theme) => [theme.id, theme]));
  return catalog.map((theme) => {
    const saved = storedById.get(theme.id);
    return saved ? { ...theme, purchased: saved.purchased, equipped: saved.equipped } : theme;
  });
}

function mergeTileSets(catalog: TileSet[], stored: TileSet[] | undefined): TileSet[] {
  if (!Array.isArray(stored) || stored.length === 0) return catalog;
  const storedById = new Map(stored.map((tileSet) => [tileSet.id, tileSet]));
  return catalog.map((tileSet) => {
    const saved = storedById.get(tileSet.id);
    return saved ? { ...tileSet, purchased: saved.purchased, equipped: saved.equipped } : tileSet;
  });
}

interface StoredShopCollections {
  themes?: Theme[];
  tileSets?: TileSet[];
}

function loadShopCollections(): ShopCollections {
  const stored = loadData<StoredShopCollections | null>(SHOP_KEY, null);
  const themes = mergeThemes(THEMES.map((theme) => ({ ...theme })), stored?.themes);
  const tileSets = mergeTileSets(TILE_SETS.map((tileSet) => ({ ...tileSet })), stored?.tileSets);

  // Reconcile the equipped ids against what is actually owned.
  const equippedTheme =
    themes.find((theme) => theme.id === (initialPlayer?.equippedThemeId ?? DEFAULT_THEME_ID) && theme.purchased) ??
    themes.find((theme) => theme.id === DEFAULT_THEME_ID) ??
    themes[0];
  if (equippedTheme) {
    themes.forEach((theme) => {
      theme.equipped = theme.id === equippedTheme.id;
    });
    applyThemeCss(equippedTheme);
  }

  const equippedTileSet =
    tileSets.find((tileSet) => tileSet.id === (initialPlayer?.equippedTileSetId ?? DEFAULT_TILE_SET_ID) && tileSet.purchased) ??
    tileSets.find((tileSet) => tileSet.id === DEFAULT_TILE_SET_ID) ??
    tileSets[0];
  if (equippedTileSet) {
    tileSets.forEach((tileSet) => {
      tileSet.equipped = tileSet.id === equippedTileSet.id;
    });
    applyTileSetCss(equippedTileSet);
  }

  return { themes, tileSets };
}

const initialCollections =
  typeof window === 'undefined'
    ? {
        themes: THEMES.map((theme) => ({ ...theme })),
        tileSets: TILE_SETS.map((tileSet) => ({ ...tileSet })),
      }
    : loadShopCollections();

function persistShop(collections: ShopCollections): void {
  saveData<ShopCollections>(SHOP_KEY, collections);
}

// ─── Booster cash-in ─────────────────────────────────────────────────────────

/** Coins paid out for the boosters a player finished the board without using. */
export interface BoosterCashIn {
  /** Unused hints that were cashed in (capped). */
  hints: number;
  /** Unused shuffles that were cashed in (capped). */
  shuffles: number;
  /** Coins the cash-in is worth. */
  coins: number;
}

/**
 * Values the unused boosters are worth at the end of a cleared board. Pure, so
 * the win screen can render exactly what `updateAfterGame` grants without
 * granting anything itself.
 */
export function calculateBoosterCashIn(
  hintsRemaining: number,
  shufflesRemaining: number,
  cleared: boolean,
): BoosterCashIn {
  if (!cleared) return { hints: 0, shuffles: 0, coins: 0 };
  const clamp = (value: number) => {
    // Zen-style unlimited budgets have nothing meaningful to cash in.
    if (value >= 999) return 0;
    return Math.max(0, Math.min(Math.floor(value) || 0, BOOSTER_CASH_IN.MAX_CASHED));
  };
  const hints = clamp(hintsRemaining);
  const shuffles = clamp(shufflesRemaining);
  return { hints, shuffles, coins: (hints + shuffles) * BOOSTER_CASH_IN.COINS_EACH };
}

interface PlayerState {
  player: PlayerProfile | null;
  /** True once the profile exists and the setup flow has completed. */
  isSetup: boolean;
  onboardingCompleted: boolean;
  /** Purchasable / unlockable themes with current ownership state. */
  themes: Theme[];
  /** Purchasable / unlockable tile sets with current ownership state. */
  tileSets: TileSet[];
  /** Re-reads the profile and onboarding flag from localStorage. */
  hydrate: () => void;
  /** Creates the player profile and marks onboarding as completed. */
  createPlayer: (profile: PlayerProfile) => void;
  /** Merges a partial patch into the current player profile. */
  updatePlayer: (patch: Partial<PlayerProfile>) => void;
  /** Records that onboarding was completed (persisted to localStorage). */
  completeOnboarding: () => void;
  /** Clears the profile and onboarding state. */
  resetPlayer: () => void;
  /** Merges a partial patch into the profile (creating a default if needed) and marks the store as set up. */
  setPlayer: (patch: Partial<PlayerProfile>) => void;
  /** Marks onboarding + profile setup as complete. */
  setupComplete: () => void;
  /** Spends coins. Returns false when the player cannot afford it. */
  spendCoins: (amount: number) => boolean;
  /** Spends gems. Returns false when the player cannot afford it. */
  spendGems: (amount: number) => boolean;
  /** Spends one hint token if available. */
  spendHintToken: () => boolean;
  /** Spends one shuffle token if available. */
  spendShuffleToken: () => boolean;
  addCoins: (amount: number) => void;
  addGems: (amount: number) => void;
  /** Adds XP, handling level-ups (and their rewards) along the way. */
  addXp: (amount: number) => void;
  addHintTokens: (amount: number) => void;
  addShuffleTokens: (amount: number) => void;
  /**
   * Applies a finished game to the profile (stats, coins, XP, stars).
   *
   * ── Counter ownership ──────────────────────────────────────────────────
   * This action is the SINGLE owner of the per-game profile counters
   * (`boardsPlayed`, `boardsCleared`, `totalPairsMatched`, `bestTime`,
   * `highestScore`, `highestCombo`, `stars`) and of the per-game coin/XP
   * grant. It is called exactly once per finished game, from
   * `gameStore.endGame`, which guards against re-entry on an already-ended
   * session. `useProgressStore.recordGameResult` deliberately does NOT touch
   * these counters (it owns statistics/missions/achievements instead), and
   * `ResultsPage` deliberately does NOT re-grant coins/XP.
   */
  updateAfterGame: (stats: {
    cleared: boolean;
    score: number;
    timeMs: number;
    pairs: number;
    hints: number;
    shuffles: number;
    combo: number;
    /** Coins to grant; falls back to the built-in formula when omitted. */
    coinsEarned?: number;
    /** XP to grant; falls back to the built-in formula when omitted. */
    xpEarned?: number;
    /** Unused-booster payout shown on the win screen (added to `coinsEarned`). */
    boosterCoins?: number;
  }) => void;
  /** Extends (`increment`) or resets the current win streak. */
  updateStreak: (increment: boolean) => void;
  setEquippedTheme: (themeId: string) => void;
  setEquippedTileSet: (tileSetId: string) => void;
  /** Re-reads the profile from localStorage. */
  loadPlayer: () => void;
  /** Writes the current profile to localStorage. */
  savePlayer: () => void;
  /** Purchases a theme (charges its price). Returns false on failure. */
  purchaseTheme: (id: string) => boolean;
  /** Equips a purchased theme and applies its CSS variables. */
  equipTheme: (id: string) => boolean;
  /** Purchases a tile set (charges its price). Returns false on failure. */
  purchaseTileSet: (id: string) => boolean;
  /** Equips a purchased tile set. */
  equipTileSet: (id: string) => boolean;
}

export const usePlayerStore = create<PlayerState>()((set, get) => ({
  player: initialPlayer,
  isSetup: initialPlayer !== null,
  onboardingCompleted: initialOnboarding,
  themes: initialCollections.themes,
  tileSets: initialCollections.tileSets,

  hydrate: () => {
    const player = typeof window === 'undefined' ? null : loadStoredPlayer();
    set({
      player,
      onboardingCompleted: player
        ? player.onboardingCompleted
        : loadData<boolean>(ONBOARDING_KEY, false),
    });
  },

  createPlayer: (profile) => {
    const player: PlayerProfile = { ...profile, onboardingCompleted: true };
    saveData(PLAYER_KEY, player);
    saveData(ONBOARDING_KEY, true);
    set({ player, onboardingCompleted: true });
  },

  updatePlayer: (patch) => {
    const current = get().player;
    if (!current) return;
    const player: PlayerProfile = { ...current, ...patch };
    saveData(PLAYER_KEY, player);
    set({ player });
  },

  completeOnboarding: () => {
    saveData(ONBOARDING_KEY, true);
    const current = get().player;
    if (current) {
      const player: PlayerProfile = { ...current, onboardingCompleted: true };
      saveData(PLAYER_KEY, player);
      set({ player, onboardingCompleted: true });
    } else {
      set({ onboardingCompleted: true });
    }
  },

  resetPlayer: () => {
    removeData(PLAYER_KEY);
    removeData(ONBOARDING_KEY);
    set({ player: null, onboardingCompleted: false });
  },

  spendCoins: (amount) => {
    const player = get().player;
    if (!player) return false;
    if (amount <= 0) return true;
    if (player.coins < amount) return false;
    get().updatePlayer({ coins: player.coins - amount });
    return true;
  },

  spendGems: (amount) => {
    const player = get().player;
    if (!player) return false;
    if (amount <= 0) return true;
    if (player.gems < amount) return false;
    get().updatePlayer({ gems: player.gems - amount });
    return true;
  },

  addCoins: (amount) => {
    const player = get().player;
    if (!player || amount <= 0) return;
    get().updatePlayer({ coins: player.coins + amount });
  },

  addGems: (amount) => {
    const player = get().player;
    if (!player || amount <= 0) return;
    get().updatePlayer({ gems: player.gems + amount });
  },

  addXp: (amount) => {
    const player = get().player;
    if (!player || amount <= 0) return;

    const maxLevel = LEVELS.MAX_LEVEL;
    const maxXp = xpForLevel(maxLevel);
    let xp = Math.min(player.xp + Math.floor(amount), maxXp);
    let level = player.level;
    let coins = player.coins;
    let gems = player.gems;
    let hintTokens = player.hintTokens;

    // Level-ups grant a flat reward per level gained.
    const LEVEL_UP_REWARD = { coins: 100, gems: 1, hintTokens: 1 };
    while (level < maxLevel && xp >= xpForLevel(level + 1)) {
      level += 1;
      coins += LEVEL_UP_REWARD.coins;
      gems += LEVEL_UP_REWARD.gems;
      hintTokens += LEVEL_UP_REWARD.hintTokens;
    }

    if (level !== player.level || xp !== player.xp) {
      get().updatePlayer({ xp, level, coins, gems, hintTokens });
    }
  },

  addHintTokens: (amount) => {
    const player = get().player;
    if (!player || amount <= 0) return;
    get().updatePlayer({ hintTokens: player.hintTokens + amount });
  },

  addShuffleTokens: (amount) => {
    const player = get().player;
    if (!player || amount <= 0) return;
    get().updatePlayer({ shuffleTokens: player.shuffleTokens + amount });
  },

  setPlayer: (patch) => {
    const base = get().player ?? createDefaultPlayer();
    const player: PlayerProfile = { ...base, ...patch };
    saveData(PLAYER_KEY, player);
    set({ player, isSetup: true });
  },

  setupComplete: () => {
    get().completeOnboarding();
    set({ isSetup: true });
  },

  spendHintToken: () => {
    const player = get().player;
    if (!player || player.hintTokens <= 0) return false;
    get().updatePlayer({ hintTokens: player.hintTokens - 1 });
    return true;
  },

  spendShuffleToken: () => {
    const player = get().player;
    if (!player || player.shuffleTokens <= 0) return false;
    get().updatePlayer({ shuffleTokens: player.shuffleTokens - 1 });
    return true;
  },

  updateAfterGame: (stats) => {
    const player = get().player;
    if (!player) return;

    const xpEarned =
      stats.xpEarned ?? XP.PER_GAME + (stats.cleared ? XP.PER_CLEAR : 0) + stats.pairs * 2;
    const coinsEarned =
      (stats.coinsEarned ?? (stats.cleared ? 50 + stats.pairs * 5 : 10 + stats.pairs * 2)) +
      (stats.boosterCoins ?? 0);

    get().updatePlayer({
      coins: player.coins + coinsEarned,
      stars: player.stars + (stats.cleared ? 1 : 0),
      boardsPlayed: player.boardsPlayed + 1,
      boardsCleared: player.boardsCleared + (stats.cleared ? 1 : 0),
      totalPairsMatched: player.totalPairsMatched + stats.pairs,
      bestTime:
        stats.cleared && (player.bestTime === null || stats.timeMs < player.bestTime)
          ? stats.timeMs
          : player.bestTime,
      highestScore: Math.max(player.highestScore, stats.score),
      highestCombo: Math.max(player.highestCombo, stats.combo),
      lastPlayedAt: Date.now(),
    });
    // Apply XP last so level-up rewards are computed on the updated profile.
    get().addXp(xpEarned);
  },

  updateStreak: (increment) => {
    const player = get().player;
    if (!player) return;
    // Consecutive-win streak — distinct from the daily login/challenge
    // streak (player.currentStreak/bestStreak, owned by useRewardStore).
    const winStreak = increment ? player.winStreak + 1 : 0;
    get().updatePlayer({
      winStreak,
      bestWinStreak: Math.max(player.bestWinStreak, winStreak),
    });
  },

  setEquippedTheme: (themeId) => {
    get().updatePlayer({ equippedThemeId: themeId });
  },

  setEquippedTileSet: (tileSetId) => {
    get().updatePlayer({ equippedTileSetId: tileSetId });
  },

  loadPlayer: () => {
    const player = typeof window === 'undefined' ? null : loadStoredPlayer();
    set({
      player,
      isSetup: player !== null,
      onboardingCompleted: player
        ? player.onboardingCompleted
        : loadData<boolean>(ONBOARDING_KEY, false),
    });
  },

  savePlayer: () => {
    const { player } = get();
    if (!player) return;
    saveData(PLAYER_KEY, player);
    saveData(ONBOARDING_KEY, player.onboardingCompleted);
  },

  purchaseTheme: (id) => {
    const theme = get().themes.find((item) => item.id === id);
    if (!theme) return false;
    if (theme.purchased) return true;

    const { coins, gems } = theme.price;
    if (coins) {
      const spent = get().spendCoins(coins);
      if (!spent) return false;
    }
    if (gems) {
      const spent = get().spendGems(gems);
      if (!spent) return false;
    }

    const themes = get().themes.map((item) =>
      item.id === id ? { ...item, purchased: true } : item,
    );
    set({ themes });
    persistShop({ themes, tileSets: get().tileSets });
    return true;
  },

  equipTheme: (id) => {
    const theme = get().themes.find((item) => item.id === id);
    if (!theme || !theme.purchased) return false;
    const themes = get().themes.map((item) => ({ ...item, equipped: item.id === id }));
    set({ themes });
    persistShop({ themes, tileSets: get().tileSets });
    get().updatePlayer({ equippedThemeId: id });
    applyThemeCss(theme);
    return true;
  },

  purchaseTileSet: (id) => {
    const tileSet = get().tileSets.find((item) => item.id === id);
    if (!tileSet) return false;
    if (tileSet.purchased) return true;

    const { coins, gems } = tileSet.price;
    if (coins) {
      const spent = get().spendCoins(coins);
      if (!spent) return false;
    }
    if (gems) {
      const spent = get().spendGems(gems);
      if (!spent) return false;
    }

    const tileSets = get().tileSets.map((item) =>
      item.id === id ? { ...item, purchased: true } : item,
    );
    set({ tileSets });
    persistShop({ themes: get().themes, tileSets });
    return true;
  },

  equipTileSet: (id) => {
    const tileSet = get().tileSets.find((item) => item.id === id);
    if (!tileSet || !tileSet.purchased) return false;
    const tileSets = get().tileSets.map((item) => ({ ...item, equipped: item.id === id }));
    set({ tileSets });
    persistShop({ themes: get().themes, tileSets });
    get().updatePlayer({ equippedTileSetId: id });
    applyTileSetCss(tileSet);
    return true;
  },
}));
