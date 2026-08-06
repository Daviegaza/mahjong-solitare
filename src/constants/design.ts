// ─── Design Tokens (JS mirror) ────────────────────────────────────────────
// The design system's source of truth is `src/styles/global.css` (CSS custom
// properties on :root). Prefer the CSS variables — `var(--color-jade)`,
// `var(--space-4)`, `var(--radius-xl)`, … — in every stylesheet and component.
//
// This module exists only for the rare case where a token is needed as a JS
// value (e.g. an inline SVG fill or a canvas draw call). Every value below is
// kept byte-for-byte in sync with global.css; if you change one, change both.
//
// Re-exported from '@/constants' for convenience.

/** Brand, surface, text and semantic colors — mirrors the `--color-*` vars. */
export const COLORS = {
  // Brand
  jade: '#2d8a6e',
  jadeLight: '#3ca88a',
  jadeDark: '#1a5c47',
  ivory: '#f5f0e8',
  ivoryDark: '#e8dcc8',
  wood: '#6b4226',
  woodLight: '#8b5e3c',
  woodDark: '#4a2c18',
  gold: '#c9a84c',
  goldLight: '#e0c878',
  // Accents
  red: '#c0392b',
  redLight: '#e74c3c',
  green: '#27ae60',
  blue: '#2980b9',
  // Surfaces
  bgDark: '#1a1a2e',
  bgLight: '#f8f6f0',
  surface: '#ffffff',
  surfaceDark: '#16213e',
  overlay: 'rgba(0, 0, 0, 0.6)',
  // Text
  textPrimary: '#1a1a2e',
  textSecondary: '#5a5a6e',
  textMuted: '#888898',
  textInverse: '#f5f0e8',
  // Semantic states
  success: '#27ae60',
  warning: '#f39c12',
  error: '#e74c3c',
  info: '#3498db',
} as const;

/** Spacing scale in pixels — mirrors the `--space-*` vars (1 = 4px). */
export const SPACING = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
} as const;

/** Border radius scale in pixels — mirrors the `--radius-*` vars. */
export const RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
} as const;

/** Font size scale in pixels — mirrors the `--font-size-*` vars. */
export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
  '5xl': 40,
} as const;

/** Box-shadow values — mirrors the `--shadow-*` vars. */
export const SHADOWS = {
  sm: '0 1px 2px rgba(0, 0, 0, 0.08), 0 1px 1px rgba(0, 0, 0, 0.04)',
  md: '0 2px 4px rgba(0, 0, 0, 0.08), 0 6px 14px rgba(0, 0, 0, 0.12)',
  lg: '0 4px 8px rgba(0, 0, 0, 0.1), 0 12px 28px rgba(0, 0, 0, 0.16)',
  xl: '0 8px 16px rgba(0, 0, 0, 0.14), 0 24px 48px rgba(0, 0, 0, 0.22)',
  gold: '0 0 20px rgba(201, 168, 76, 0.4)',
  focus: '0 0 0 3px rgba(201, 168, 76, 0.35), 0 0 16px rgba(201, 168, 76, 0.3)',
} as const;
