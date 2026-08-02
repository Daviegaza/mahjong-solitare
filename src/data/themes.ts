// ─── Theme Catalog ───────────────────────────────────────────────────────────
// All purchasable / unlockable table themes in the game. Ownership lives in
// the player / inventory stores (persisted), while this module is the source
// of truth for the catalog itself: names, prices, unlock levels and the CSS
// custom properties each theme applies when equipped.
//
// Each theme defines two groups of variables:
//   - app chrome: `--color-*` / `--tile-*` consumed by the pages
//   - table theme: `--board-bg`, `--board-accent`, `--tile-face`, `--tile-edge`
//     consumed by the game board

import type { Theme, ThemeCategory } from '@/types';

/**
 * The theme equipped by default for new players (free of charge).
 */
export const DEFAULT_THEME_ID = 'classic';

interface ThemePalette {
  bgDark: string;
  surfaceDark: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  jade: string;
  jadeLight: string;
  jadeDark: string;
  gold: string;
  tileBg: string;
  tileBgFree: string;
  tileBorder: string;
  tileText: string;
}

/** Turns a palette into the CSS custom properties a theme overrides. */
function themeVars(palette: ThemePalette): Record<string, string> {
  return {
    '--color-bg-dark': palette.bgDark,
    '--color-surface-dark': palette.surfaceDark,
    '--color-surface': palette.surface,
    '--color-text-primary': palette.textPrimary,
    '--color-text-secondary': palette.textSecondary,
    '--color-text-muted': palette.textMuted,
    '--color-jade': palette.jade,
    '--color-jade-light': palette.jadeLight,
    '--color-jade-dark': palette.jadeDark,
    '--color-gold': palette.gold,
    '--tile-bg': palette.tileBg,
    '--tile-bg-free': palette.tileBgFree,
    '--tile-border': palette.tileBorder,
    '--tile-text': palette.tileText,
    // Table-theme variables consumed by the game board.
    '--board-bg': palette.bgDark,
    '--board-accent': palette.gold,
    '--tile-face': palette.tileBg,
    '--tile-edge': palette.tileBorder,
  };
}

interface ThemeMeta {
  id: string;
  name: string;
  description: string;
  previewColor: string;
  price: { coins?: number; gems?: number };
  unlockLevel: number;
  category: ThemeCategory;
}

const THEME_META: ThemeMeta[] = [
  {
    id: 'classic',
    name: 'Classic Wood',
    description: 'The timeless carved-wood table. Warm, familiar, and always in style.',
    previewColor: '#8d6e63',
    price: { coins: 0 },
    unlockLevel: 1,
    category: 'nature',
  },
  {
    id: 'bamboo-garden',
    name: 'Bamboo Garden',
    description: 'Serene bamboo greens with warm ivory tiles. The classic zen look.',
    previewColor: '#2d6a4f',
    price: { coins: 0 },
    unlockLevel: 1,
    category: 'nature',
  },
  {
    id: 'cherry-blossom',
    name: 'Cherry Blossom',
    description: 'Delicate pinks of spring sakura in full bloom.',
    previewColor: '#f4c2d0',
    price: { gems: 160 },
    unlockLevel: 3,
    category: 'cultural',
  },
  {
    id: 'ocean-calm',
    name: 'Ocean Calm',
    description: 'Cool teal blues that feel as calm as a sea breeze.',
    previewColor: '#1b6ca8',
    price: { gems: 180 },
    unlockLevel: 4,
    category: 'nature',
  },
  {
    id: 'neon-city',
    name: 'Neon City',
    description: 'Electric purples and pinks for a late-night arcade vibe.',
    previewColor: '#2b1055',
    price: { gems: 220 },
    unlockLevel: 5,
    category: 'modern',
  },
  {
    id: 'snow-pavilion',
    name: 'Snow Pavilion',
    description: 'Soft icy blues and crisp whites of a winter pavilion.',
    previewColor: '#a8c8e8',
    price: { gems: 200 },
    unlockLevel: 6,
    category: 'nature',
  },
  {
    id: 'mountain-temple',
    name: 'Mountain Temple',
    description: 'Stone and moss hues from a quiet mountain shrine.',
    previewColor: '#6f5b3e',
    price: { coins: 4500 },
    unlockLevel: 7,
    category: 'cultural',
  },
  {
    id: 'royal-palace',
    name: 'Royal Palace',
    description: 'Deep crimson and gold, fit for a mahjong emperor.',
    previewColor: '#8c2f39',
    price: { coins: 6000 },
    unlockLevel: 8,
    category: 'royal',
  },
  {
    id: 'sunset-courtyard',
    name: 'Sunset Courtyard',
    description: 'Warm amber and terracotta from a golden hour garden.',
    previewColor: '#e07a3f',
    price: { coins: 5200 },
    unlockLevel: 9,
    category: 'cultural',
  },
  {
    id: 'galaxy',
    name: 'Galaxy',
    description: 'Deep space indigo scattered with starlight accents.',
    previewColor: '#0b0f2a',
    price: { gems: 350 },
    unlockLevel: 10,
    category: 'fantasy',
  },
  {
    id: 'midnight-gold',
    name: 'Midnight Gold',
    description: 'Black velvet and glowing gold for the late-night high roller.',
    previewColor: '#1c1726',
    price: { coins: 9000 },
    unlockLevel: 12,
    category: 'royal',
  },
  {
    id: 'minimal-light',
    name: 'Minimal Light',
    description: 'Clean, bright, and calm. No distractions, just tiles.',
    previewColor: '#f2f2ed',
    price: { coins: 400 },
    unlockLevel: 2,
    category: 'minimal',
  },
  {
    id: 'dark-jade',
    name: 'Dark Jade',
    description: 'Deep green jade on near-black, subtle and elegant.',
    previewColor: '#0f3d2e',
    price: { coins: 3200 },
    unlockLevel: 6,
    category: 'minimal',
  },
];

const THEME_PALETTES: Record<string, ThemePalette> = {
  classic: {
    bgDark: '#241a15', surfaceDark: '#2f241d', surface: '#3a2c22',
    textPrimary: '#f3e9de', textSecondary: '#c9b8a4', textMuted: '#a08c76',
    jade: '#8d6e63', jadeLight: '#a1887f', jadeDark: '#5d4037', gold: '#c9a84c',
    tileBg: '#d7ccc8', tileBgFree: '#e0d6d0', tileBorder: '#795548', tileText: '#3e2723',
  },
  'bamboo-garden': {
    bgDark: '#0f2b20', surfaceDark: '#143526', surface: '#1a4030',
    textPrimary: '#eef5f0', textSecondary: '#a9c2b4', textMuted: '#7e9889',
    jade: '#3ca88a', jadeLight: '#4fc298', jadeDark: '#1a5c47', gold: '#d4b96a',
    tileBg: '#f5f0e8', tileBgFree: '#faf7f0', tileBorder: '#c9b896', tileText: '#2c1810',
  },
  'cherry-blossom': {
    bgDark: '#241219', surfaceDark: '#331a24', surface: '#3d1f2b',
    textPrimary: '#fbeef2', textSecondary: '#dfc0cb', textMuted: '#b896a4',
    jade: '#d4719b', jadeLight: '#e08db0', jadeDark: '#9c4a6f', gold: '#d9a25f',
    tileBg: '#fbeef2', tileBgFree: '#fff6f8', tileBorder: '#e5bccb', tileText: '#4a2433',
  },
  'ocean-calm': {
    bgDark: '#0c1f33', surfaceDark: '#12283f', surface: '#16304c',
    textPrimary: '#e3eef7', textSecondary: '#a9c2d6', textMuted: '#7e99ae',
    jade: '#2f9e9e', jadeLight: '#45b8b8', jadeDark: '#1c6f6f', gold: '#d4b96a',
    tileBg: '#e6f2f7', tileBgFree: '#f0f8fb', tileBorder: '#a8c8dd', tileText: '#14324a',
  },
  'neon-city': {
    bgDark: '#0d0520', surfaceDark: '#160a33', surface: '#1d0e42',
    textPrimary: '#f0e9ff', textSecondary: '#b9a8e8', textMuted: '#8f7cc2',
    jade: '#00e5ff', jadeLight: '#5cf0ff', jadeDark: '#009db3', gold: '#ffb300',
    tileBg: '#241349', tileBgFree: '#2b1754', tileBorder: '#5b2a86', tileText: '#d6f6ff',
  },
  'snow-pavilion': {
    bgDark: '#141c26', surfaceDark: '#1c2735', surface: '#22303f',
    textPrimary: '#e9f1f8', textSecondary: '#b3c4d5', textMuted: '#8799ab',
    jade: '#6f9ec7', jadeLight: '#8db4d6', jadeDark: '#4a7398', gold: '#d0b066',
    tileBg: '#eef4fa', tileBgFree: '#f7fbfe', tileBorder: '#c3d5e8', tileText: '#22303f',
  },
  'mountain-temple': {
    bgDark: '#1d1a14', surfaceDark: '#292418', surface: '#332d1f',
    textPrimary: '#ece6d8', textSecondary: '#c0b8a4', textMuted: '#958d78',
    jade: '#7a8f6f', jadeLight: '#93a887', jadeDark: '#55684c', gold: '#c2a86b',
    tileBg: '#e8e2d2', tileBgFree: '#f0ebdd', tileBorder: '#b9ae8d', tileText: '#2c2a24',
  },
  'royal-palace': {
    bgDark: '#2b0f14', surfaceDark: '#3a1620', surface: '#451c28',
    textPrimary: '#f7ece2', textSecondary: '#d3b8a6', textMuted: '#a88a78',
    jade: '#b8912f', jadeLight: '#c9a63f', jadeDark: '#7a5319', gold: '#d4af37',
    tileBg: '#f5ead6', tileBgFree: '#faf2e4', tileBorder: '#b9a276', tileText: '#3a2018',
  },
  'sunset-courtyard': {
    bgDark: '#2b1408', surfaceDark: '#3d1f0f', surface: '#482613',
    textPrimary: '#f8ece0', textSecondary: '#d8b49a', textMuted: '#ad8870',
    jade: '#cc7a3f', jadeLight: '#e0914f', jadeDark: '#8f4f22', gold: '#e8a24c',
    tileBg: '#fbead8', tileBgFree: '#fdf3e6', tileBorder: '#e0c09a', tileText: '#4a2c18',
  },
  galaxy: {
    bgDark: '#070b1d', surfaceDark: '#0e1430', surface: '#131a3d',
    textPrimary: '#eae4ff', textSecondary: '#b4a9e8', textMuted: '#8a7fc2',
    jade: '#8b5cf6', jadeLight: '#a78bfa', jadeDark: '#5b3bc4', gold: '#f59e0b',
    tileBg: '#141a3d', tileBgFree: '#191f47', tileBorder: '#3b2f7a', tileText: '#e6e0ff',
  },
  'midnight-gold': {
    bgDark: '#0e0c16', surfaceDark: '#191526', surface: '#201a2e',
    textPrimary: '#f2ecdc', textSecondary: '#c6b98e', textMuted: '#9c9069',
    jade: '#c9a84c', jadeLight: '#e0c878', jadeDark: '#8a6f2a', gold: '#e0c878',
    tileBg: '#241d33', tileBgFree: '#2a2240', tileBorder: '#6b5a2e', tileText: '#f0e6c8',
  },
  'minimal-light': {
    bgDark: '#eceae4', surfaceDark: '#e2dfd6', surface: '#f7f6f2',
    textPrimary: '#20202a', textSecondary: '#5c5c68', textMuted: '#8b8b96',
    jade: '#2d8a6e', jadeLight: '#3ca88a', jadeDark: '#1a5c47', gold: '#b8963c',
    tileBg: '#f7f6f2', tileBgFree: '#fdfdfb', tileBorder: '#d8d5cc', tileText: '#26262c',
  },
  'dark-jade': {
    bgDark: '#081a13', surfaceDark: '#0e261c', surface: '#122c21',
    textPrimary: '#dcefe4', textSecondary: '#a3c4b2', textMuted: '#78998a',
    jade: '#1f8a5f', jadeLight: '#2fa872', jadeDark: '#14563c', gold: '#c9a84c',
    tileBg: '#102c20', tileBgFree: '#143626', tileBorder: '#245c42', tileText: '#cfe8da',
  },
};

const THEME_CSS_KEYS = Array.from(
  new Set(Object.values(THEME_PALETTES).flatMap((palette) => Object.keys(themeVars(palette)))),
);

/**
 * The full catalog of themes. The default theme ships purchased + equipped.
 */
export const THEMES: Theme[] = THEME_META.map((meta) => ({
  ...meta,
  purchased: meta.id === DEFAULT_THEME_ID,
  equipped: meta.id === DEFAULT_THEME_ID,
  cssVariables: themeVars(THEME_PALETTES[meta.id] ?? THEME_PALETTES[DEFAULT_THEME_ID]),
}));

/**
 * Look up a theme by its id.
 */
export function getThemeById(id: string): Theme | undefined {
  return THEMES.find((theme) => theme.id === id);
}

/**
 * Applies (or clears) a theme's CSS custom properties on the document root
 * so the board and surrounding UI adopt the theme colors. Passing `null`
 * restores the defaults by removing every theme-controlled variable. Safe
 * no-op outside the browser.
 */
export function applyThemeCss(theme: Theme | null): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const key of THEME_CSS_KEYS) {
    root.style.removeProperty(key);
  }
  if (!theme) return;
  for (const [key, value] of Object.entries(theme.cssVariables)) {
    root.style.setProperty(key, value);
  }
}
