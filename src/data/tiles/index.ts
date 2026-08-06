import type { TileSet, TileSetStyle } from '@/types';

/**
 * The tile set equipped by default for new players.
 */
export const DEFAULT_TILE_SET_ID = 'classic-ivory';

// ─── Tile set styles ─────────────────────────────────────────────────────────
// Each style block is the complete visual identity of a set. Values are
// written to `--tile-*` CSS custom properties on the document root when a
// set is equipped (see `applyTileSetCss` below); the tile components consume
// them with the Classic Ivory look as fallback defaults.

/** Classic ivory: warm bone faces, dark ink, gold selection. */
const CLASSIC_IVORY_STYLE: TileSetStyle = {
  faceStyle: 'classic',
  faceGradient: ['#fdfaf3', '#faf7f0', '#ece0c7'],
  borderColor: '#c9b896',
  borderSelectedColor: '#c9a84c',
  edgeColor: '#d4c49d',
  edgeDarkColor: '#b3a276',
  textColor: '#2c1810',
  accentColor: '#c9a84c',
  glowColor: '#c9a84c',
  symbolRed: '#c0392b',
  symbolGreen: '#27ae60',
  symbolBlue: '#2980b9',
  symbolMuted: '#8a8073',
  sheen: 'rgba(255, 255, 255, 0.4)',
};

/**
 * All purchasable / unlockable tile sets in the game.
 */
export const TILE_SETS: TileSet[] = [
  {
    id: 'classic-ivory',
    name: 'Classic Ivory',
    description: 'Classic ivory tiles with dark markings. The timeless mahjong look.',
    rarity: 'bronze',
    price: { coins: 0 },
    unlockLevel: 1,
    purchased: true,
    equipped: true,
    largePrint: false,
    highContrast: false,
    style: CLASSIC_IVORY_STYLE,
  },
  {
    id: 'jade',
    name: 'Jade',
    description: 'Green jade tiles with gold markings, fit for an emperor.',
    rarity: 'silver',
    price: { gems: 120 },
    unlockLevel: 5,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'dark',
      faceGradient: ['#2f9d70', '#1e7a52', '#135238'],
      borderColor: '#0d3f28',
      borderSelectedColor: '#ffd97a',
      edgeColor: '#0f4a30',
      edgeDarkColor: '#092e1e',
      textColor: '#f3e2ab',
      accentColor: '#e8c86a',
      glowColor: '#ffd97a',
      symbolPrimary: '#f5e6b8',
      symbolRed: '#ffb08c',
      symbolGreen: '#c9f5d1',
      symbolBlue: '#a9d9ff',
      symbolMuted: 'rgba(243, 226, 171, 0.66)',
      sheen: 'rgba(255, 255, 255, 0.22)',
    },
  },
  {
    id: 'bamboo',
    name: 'Bamboo',
    description: 'Natural bamboo texture look with carved symbols.',
    rarity: 'silver',
    price: { coins: 2000 },
    unlockLevel: 4,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'classic',
      faceGradient: ['#eef2d9', '#dde4c0', '#c0cc9c'],
      borderColor: '#8fa065',
      borderSelectedColor: '#5c7a2e',
      edgeColor: '#aab884',
      edgeDarkColor: '#8b9a66',
      textColor: '#2f3a16',
      accentColor: '#7a9a3f',
      glowColor: '#a4c452',
      symbolRed: '#a8432c',
      symbolGreen: '#3e7a34',
      symbolBlue: '#3d6b8a',
      symbolMuted: '#77855a',
      sheen: 'rgba(255, 255, 255, 0.32)',
    },
  },
  {
    id: 'porcelain',
    name: 'Porcelain',
    description: 'Blue and white porcelain style, hand-painted like fine china.',
    rarity: 'silver',
    price: { coins: 2500 },
    unlockLevel: 6,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'classic',
      faceGradient: ['#ffffff', '#f2f7fd', '#dbe8f6'],
      borderColor: '#9db8d8',
      borderSelectedColor: '#3a6ea5',
      edgeColor: '#c3d6ea',
      edgeDarkColor: '#a2bcd8',
      textColor: '#1e4a7a',
      accentColor: '#3a6ea5',
      glowColor: '#6ba3d8',
      symbolPrimary: '#1e4a7a',
      symbolRed: '#a5405c',
      symbolGreen: '#2e6e64',
      symbolBlue: '#2456a0',
      symbolMuted: '#7d97b5',
      sheen: 'rgba(255, 255, 255, 0.55)',
    },
  },
  {
    id: 'royal-gold',
    name: 'Royal Gold',
    description: 'Gold tiles with red accents. For players who demand luxury.',
    rarity: 'gold',
    price: { gems: 250 },
    unlockLevel: 8,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'classic',
      faceGradient: ['#f9e3a0', '#eac768', '#ca9c3c'],
      borderColor: '#a87b1f',
      borderSelectedColor: '#a11212',
      edgeColor: '#b98a2c',
      edgeDarkColor: '#94691c',
      textColor: '#4a2410',
      accentColor: '#b3261e',
      glowColor: '#ff9d3f',
      symbolRed: '#a11212',
      symbolGreen: '#2c6e35',
      symbolBlue: '#274f8a',
      symbolMuted: '#8a6a34',
      sheen: 'rgba(255, 255, 255, 0.45)',
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian',
    description: 'Black tiles with silver markings, carved from volcanic glass.',
    rarity: 'gold',
    price: { gems: 300 },
    unlockLevel: 10,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'dark',
      faceGradient: ['#2c2c36', '#1b1b23', '#101014'],
      borderColor: '#42424e',
      borderSelectedColor: '#e0e4ee',
      edgeColor: '#0c0c10',
      edgeDarkColor: '#060608',
      textColor: '#d9dde8',
      accentColor: '#c3c9d8',
      glowColor: '#e6ebf7',
      symbolPrimary: '#d9dde8',
      symbolRed: '#ff8f78',
      symbolGreen: '#82e0a4',
      symbolBlue: '#84bbff',
      symbolMuted: 'rgba(217, 221, 232, 0.55)',
      sheen: 'rgba(255, 255, 255, 0.13)',
    },
  },
  {
    id: 'neon',
    name: 'Neon',
    description: 'Bright neon colors on dark tiles for a night-city glow.',
    rarity: 'gold',
    price: { gems: 200 },
    unlockLevel: 7,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'neon',
      faceGradient: ['#1e2540', '#151a30', '#0b0f1e'],
      borderColor: '#00c8e8',
      borderSelectedColor: '#ff2ec4',
      edgeColor: '#0a1226',
      edgeDarkColor: '#050a16',
      textColor: '#7df9ff',
      accentColor: '#00e5ff',
      glowColor: '#ff2ec4',
      symbolPrimary: '#7df9ff',
      symbolRed: '#ff5fae',
      symbolGreen: '#3dffb2',
      symbolBlue: '#54c6ff',
      symbolMuted: 'rgba(125, 249, 255, 0.6)',
      symbolGlow: 'currentcolor',
      sheen: 'rgba(120, 240, 255, 0.1)',
    },
  },
  {
    id: 'crystal',
    name: 'Crystal',
    description: 'Translucent crystal appearance that shimmers as tiles move.',
    rarity: 'diamond',
    price: { gems: 400 },
    unlockLevel: 12,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'crystal',
      faceGradient: ['#f6fcff', '#dcf1fb', '#b6dcf0'],
      borderColor: '#8fc6e4',
      borderSelectedColor: '#4aa8d8',
      edgeColor: '#a6d2e8',
      edgeDarkColor: '#84b8d4',
      textColor: '#1d5b80',
      accentColor: '#4aa8d8',
      glowColor: '#9fe0ff',
      symbolRed: '#b34a6a',
      symbolGreen: '#2e8a78',
      symbolBlue: '#2470a8',
      symbolMuted: '#6d97ae',
      symbolGlow: 'rgba(160, 220, 255, 0.55)',
      sheen: 'rgba(255, 255, 255, 0.65)',
    },
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean white with minimal markings for a calm, modern look.',
    rarity: 'silver',
    price: { coins: 1500 },
    unlockLevel: 3,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'minimal',
      faceGradient: ['#ffffff', '#fafaf8', '#e9e9e4'],
      borderColor: '#d8d8d0',
      borderSelectedColor: '#33333a',
      edgeColor: '#e2e2da',
      edgeDarkColor: '#c8c8c0',
      textColor: '#2a2a32',
      accentColor: '#5a5a66',
      glowColor: '#8a8a96',
      symbolRed: '#c25050',
      symbolGreen: '#4a8a5a',
      symbolBlue: '#4a6e9a',
      symbolMuted: '#9a9aa4',
      sheen: 'rgba(255, 255, 255, 0.3)',
    },
  },
  {
    id: 'large-print',
    name: 'Large Print',
    description: 'Large symbols for accessibility, so every tile is easy to read.',
    rarity: 'bronze',
    price: { coins: 500 },
    unlockLevel: 1,
    purchased: false,
    equipped: false,
    largePrint: true,
    highContrast: false,
    style: {
      ...CLASSIC_IVORY_STYLE,
      textColor: '#1a1a2e',
      symbolMuted: '#6b6355',
    },
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    description: 'High contrast black and white tiles for accessibility.',
    rarity: 'bronze',
    price: { coins: 500 },
    unlockLevel: 1,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: true,
    style: {
      faceStyle: 'minimal',
      faceGradient: ['#ffffff', '#ffffff', '#f2f2f2'],
      borderColor: '#000000',
      borderSelectedColor: '#ff0000',
      edgeColor: '#666666',
      edgeDarkColor: '#333333',
      textColor: '#000000',
      accentColor: '#ff0000',
      glowColor: '#ff0000',
      symbolRed: '#b00000',
      symbolGreen: '#005c00',
      symbolBlue: '#0000b0',
      symbolMuted: '#333333',
      sheen: 'rgba(255, 255, 255, 0)',
    },
  },
  {
    id: 'kenyan-pattern',
    name: 'Kenyan Pattern',
    description: 'Inspired by Kenyan patterns with warm earth tones and bold geometry.',
    rarity: 'diamond',
    price: { gems: 350 },
    unlockLevel: 11,
    purchased: false,
    equipped: false,
    largePrint: false,
    highContrast: false,
    style: {
      faceStyle: 'pattern',
      faceGradient: ['#d98c4a', '#b5651d', '#8a4513'],
      borderColor: '#5c2e0a',
      borderSelectedColor: '#f2c94c',
      edgeColor: '#7a3c10',
      edgeDarkColor: '#5a2c0c',
      textColor: '#fdf0d5',
      accentColor: '#f2c94c',
      glowColor: '#ffb144',
      symbolPrimary: '#fdf0d5',
      symbolRed: '#5c1208',
      symbolGreen: '#1e4620',
      symbolBlue: '#1d2f5c',
      symbolMuted: 'rgba(253, 240, 213, 0.72)',
      sheen: 'rgba(255, 255, 255, 0.2)',
    },
  },
];

/**
 * Look up a tile set by its id.
 */
export function getTileSetById(id: string): TileSet | undefined {
  return TILE_SETS.find((tileSet) => tileSet.id === id);
}

// ─── Applying a tile set as CSS custom properties ────────────────────────────

/** Turns a tile set style into the `--tile-*` CSS custom properties it owns. */
export function tileSetVars(style: TileSetStyle): Record<string, string> {
  const [top, mid, bottom] = style.faceGradient;
  return {
    '--tile-face-top': top,
    '--tile-face-mid': mid,
    '--tile-face-bottom': bottom,
    '--tile-border': style.borderColor,
    '--tile-border-selected': style.borderSelectedColor,
    '--tile-edge': style.edgeColor,
    '--tile-edge-dark': style.edgeDarkColor,
    '--tile-text': style.textColor,
    '--tile-accent': style.accentColor,
    '--tile-glow': style.glowColor ?? style.accentColor,
    '--tile-symbol-primary': style.symbolPrimary ?? style.textColor,
    '--tile-symbol-red': style.symbolRed,
    '--tile-symbol-green': style.symbolGreen,
    '--tile-symbol-blue': style.symbolBlue,
    '--tile-symbol-muted': style.symbolMuted,
    '--tile-symbol-glow': style.symbolGlow ?? 'transparent',
    '--tile-sheen': style.sheen ?? 'rgba(255, 255, 255, 0.4)',
    // Legacy aliases consumed by small tile previews around the app.
    '--tile-bg': mid,
  };
}

const TILE_CSS_KEYS = Object.keys(tileSetVars(CLASSIC_IVORY_STYLE));

/**
 * Applies (or clears) a tile set's CSS custom properties on the document
 * root so every rendered tile adopts the set's look. Mirrors
 * `applyThemeCss` in `data/themes`. Passing `null` restores the defaults
 * defined in `global.css` / the tile component fallbacks. Safe no-op
 * outside the browser.
 */
export function applyTileSetCss(tileSet: TileSet | null): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const key of TILE_CSS_KEYS) {
    root.style.removeProperty(key);
  }
  if (!tileSet) return;
  for (const [key, value] of Object.entries(tileSetVars(tileSet.style))) {
    root.style.setProperty(key, value);
  }
}
