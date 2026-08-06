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

/**
 * Optional board-specific overrides. Every field has a sensible default
 * derived from the base palette, so most themes only override a couple.
 */
interface BoardOverrides {
  /** Board gradient stops (top → mid → bottom). */
  top?: string;
  mid?: string;
  bottom?: string;
  /** HUD panel gradient start / end (usually semi-transparent). */
  panel?: string;
  panelDeep?: string;
  /** HUD panel border tint. */
  panelBorder?: string;
  /** HUD text color. */
  text?: string;
  /** Board accent (chips, highlights). Defaults to the palette gold. */
  accent?: string;
  /** Opacity of the painted garden artwork under the gradient (0-1). */
  artOpacity?: number;
}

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
  board?: BoardOverrides;
}

// ─── Small color helpers (hex in, css color out) ─────────────────────────────

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value.split('').map((c) => c + c).join('')
      : value;
  const num = Number.parseInt(full, 16);
  return [(num >> 16) & 0xff, (num >> 8) & 0xff, num & 0xff];
}

/** hex → rgba() string. Passes non-hex colors through untouched. */
function rgba(color: string, alpha: number): string {
  if (!color.startsWith('#')) return color;
  const [r, g, b] = hexToRgb(color);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Mixes a hex color toward white (amount > 0) or black (amount < 0). */
function shade(color: string, amount: number): string {
  if (!color.startsWith('#')) return color;
  const [r, g, b] = hexToRgb(color);
  const target = amount >= 0 ? 255 : 0;
  const t = Math.min(1, Math.abs(amount));
  const mix = (c: number) => Math.round(c + (target - c) * t);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

/**
 * Turns a palette into the CSS custom properties a theme overrides.
 *
 * These are written onto `document.documentElement`, so ONLY board-scoped
 * `--board-*` variables belong here — the game screen is the sole consumer.
 * The generic `--color-*` tokens (text/surface/jade/gold) are app-wide
 * defaults used by light-background pages (onboarding, profile setup, shop
 * dialogs, etc.); overriding them per-theme previously clobbered those
 * pages' text contrast whenever a non-default theme was equipped.
 */
function themeVars(palette: ThemePalette): Record<string, string> {
  const board = palette.board ?? {};
  const boardText = board.text ?? palette.textPrimary;
  const accent = board.accent ?? palette.gold;
  return {
    // Table-theme variables consumed by the game screen. Tile appearance is
    // owned by the equipped tile set (see data/tiles), not the theme.
    '--board-bg': board.mid ?? palette.bgDark,
    '--board-bg-top': board.top ?? shade(palette.bgDark, 0.14),
    '--board-bg-bottom': board.bottom ?? shade(palette.bgDark, -0.4),
    '--board-accent': accent,
    '--board-accent-soft': rgba(accent, 0.18),
    '--board-panel': board.panel ?? rgba(palette.surfaceDark, 0.93),
    '--board-panel-deep': board.panelDeep ?? rgba(palette.bgDark, 0.93),
    '--board-panel-border': board.panelBorder ?? rgba(accent, 0.45),
    '--board-panel-border-soft': rgba(accent, 0.24),
    '--board-text': boardText,
    '--board-text-dim': rgba(boardText, 0.6),
    '--game-art-opacity': String(board.artOpacity ?? 0.14),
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
  // The default theme reproduces the hand-tuned moonlit-garden game screen
  // exactly (full-opacity artwork, deep teal-green panels, gold trim).
  classic: {
    bgDark: '#241a15', surfaceDark: '#2f241d', surface: '#3a2c22',
    textPrimary: '#f3e9de', textSecondary: '#c9b8a4', textMuted: '#a08c76',
    jade: '#8d6e63', jadeLight: '#a1887f', jadeDark: '#5d4037', gold: '#c9a84c',
    board: {
      top: '#0a2c30', mid: '#06181c', bottom: '#03110f',
      panel: 'rgba(4, 58, 49, 0.94)', panelDeep: 'rgba(3, 27, 29, 0.94)',
      panelBorder: 'rgba(239, 190, 95, 0.45)', text: '#fff0c6',
      accent: '#e9bd66', artOpacity: 1,
    },
  },
  'bamboo-garden': {
    bgDark: '#0f2b20', surfaceDark: '#143526', surface: '#1a4030',
    textPrimary: '#eef5f0', textSecondary: '#a9c2b4', textMuted: '#7e9889',
    jade: '#3ca88a', jadeLight: '#4fc298', jadeDark: '#1a5c47', gold: '#d4b96a',
    board: { top: '#1a4a34', artOpacity: 0.5 },
  },
  'cherry-blossom': {
    bgDark: '#241219', surfaceDark: '#331a24', surface: '#3d1f2b',
    textPrimary: '#fbeef2', textSecondary: '#dfc0cb', textMuted: '#b896a4',
    jade: '#d4719b', jadeLight: '#e08db0', jadeDark: '#9c4a6f', gold: '#d9a25f',
    board: { top: '#4a2334', accent: '#e79bb8', artOpacity: 0.12 },
  },
  'ocean-calm': {
    bgDark: '#0c1f33', surfaceDark: '#12283f', surface: '#16304c',
    textPrimary: '#e3eef7', textSecondary: '#a9c2d6', textMuted: '#7e99ae',
    jade: '#2f9e9e', jadeLight: '#45b8b8', jadeDark: '#1c6f6f', gold: '#d4b96a',
    board: { top: '#14395c', accent: '#5fc4c4', artOpacity: 0.12 },
  },
  'neon-city': {
    bgDark: '#0d0520', surfaceDark: '#160a33', surface: '#1d0e42',
    textPrimary: '#f0e9ff', textSecondary: '#b9a8e8', textMuted: '#8f7cc2',
    jade: '#00e5ff', jadeLight: '#5cf0ff', jadeDark: '#009db3', gold: '#ffb300',
    board: {
      top: '#2b1055', panelBorder: 'rgba(0, 229, 255, 0.4)',
      accent: '#ff3fd8', artOpacity: 0.08,
    },
  },
  'snow-pavilion': {
    bgDark: '#141c26', surfaceDark: '#1c2735', surface: '#22303f',
    textPrimary: '#e9f1f8', textSecondary: '#b3c4d5', textMuted: '#8799ab',
    jade: '#6f9ec7', jadeLight: '#8db4d6', jadeDark: '#4a7398', gold: '#d0b066',
    board: { top: '#31445c', accent: '#a8c8e8', artOpacity: 0.14 },
  },
  'mountain-temple': {
    bgDark: '#1d1a14', surfaceDark: '#292418', surface: '#332d1f',
    textPrimary: '#ece6d8', textSecondary: '#c0b8a4', textMuted: '#958d78',
    jade: '#7a8f6f', jadeLight: '#93a887', jadeDark: '#55684c', gold: '#c2a86b',
    board: { top: '#3c382a', artOpacity: 0.2 },
  },
  'royal-palace': {
    bgDark: '#2b0f14', surfaceDark: '#3a1620', surface: '#451c28',
    textPrimary: '#f7ece2', textSecondary: '#d3b8a6', textMuted: '#a88a78',
    jade: '#b8912f', jadeLight: '#c9a63f', jadeDark: '#7a5319', gold: '#d4af37',
    board: { top: '#571d26', panelBorder: 'rgba(212, 175, 55, 0.55)', artOpacity: 0.1 },
  },
  'sunset-courtyard': {
    bgDark: '#2b1408', surfaceDark: '#3d1f0f', surface: '#482613',
    textPrimary: '#f8ece0', textSecondary: '#d8b49a', textMuted: '#ad8870',
    jade: '#cc7a3f', jadeLight: '#e0914f', jadeDark: '#8f4f22', gold: '#e8a24c',
    board: { top: '#6b3413', artOpacity: 0.12 },
  },
  galaxy: {
    bgDark: '#070b1d', surfaceDark: '#0e1430', surface: '#131a3d',
    textPrimary: '#eae4ff', textSecondary: '#b4a9e8', textMuted: '#8a7fc2',
    jade: '#8b5cf6', jadeLight: '#a78bfa', jadeDark: '#5b3bc4', gold: '#f59e0b',
    board: {
      top: '#161c4a', panelBorder: 'rgba(139, 92, 246, 0.45)',
      accent: '#a78bfa', artOpacity: 0.08,
    },
  },
  'midnight-gold': {
    bgDark: '#0e0c16', surfaceDark: '#191526', surface: '#201a2e',
    textPrimary: '#f2ecdc', textSecondary: '#c6b98e', textMuted: '#9c9069',
    jade: '#c9a84c', jadeLight: '#e0c878', jadeDark: '#8a6f2a', gold: '#e0c878',
    board: { top: '#241d33', panelBorder: 'rgba(224, 200, 120, 0.5)', artOpacity: 0.1 },
  },
  'minimal-light': {
    bgDark: '#eceae4', surfaceDark: '#e2dfd6', surface: '#f7f6f2',
    textPrimary: '#20202a', textSecondary: '#5c5c68', textMuted: '#8b8b96',
    jade: '#2d8a6e', jadeLight: '#3ca88a', jadeDark: '#1a5c47', gold: '#b8963c',
    board: {
      top: '#f7f6f2', bottom: '#d8d5cc',
      panel: 'rgba(255, 255, 255, 0.9)', panelDeep: 'rgba(236, 234, 228, 0.92)',
      panelBorder: 'rgba(140, 130, 100, 0.4)', text: '#26262c',
      accent: '#b8963c', artOpacity: 0.06,
    },
  },
  'dark-jade': {
    bgDark: '#081a13', surfaceDark: '#0e261c', surface: '#122c21',
    textPrimary: '#dcefe4', textSecondary: '#a3c4b2', textMuted: '#78998a',
    jade: '#1f8a5f', jadeLight: '#2fa872', jadeDark: '#14563c', gold: '#c9a84c',
    board: { top: '#123626', artOpacity: 0.4 },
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
