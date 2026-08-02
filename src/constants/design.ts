// ─── Design System Tokens ─────────────────────────────────────────────────
// Core design tokens shared across the UI: colors, spacing, radii, type,
// shadows, motion, z-index, breakpoints and safe-area insets.
//
// Usage:
//   import { COLORS, SPACING, RADIUS, FONT_SIZES, SHADOWS } from '@/constants/design';
//
// These tokens are also re-exported from '@/constants' for convenience.

const JADE = '#2E9E6B';

/** Brand and semantic colors. `jade` is the primary brand color. */
export const COLORS = {
  // Brand
  jade: JADE,
  primary: JADE,
  jadeLight: '#58C98F',
  jadeDark: '#1F7A52',
  ivory: '#F6F1E3',
  ivoryDark: '#E4DBC2',
  wood: '#8B5E3C',
  woodLight: '#B0815A',
  woodDark: '#6A4529',
  gold: '#E8B63C',
  goldLight: '#F4D078',
  // Accents
  red: '#D94F4F',
  green: '#3E9B5C',
  blue: '#3E7BB8',
  // Surfaces
  bgDark: '#14251C',
  bgLight: '#F4F1E8',
  surface: '#FBF9F2',
  surfaceDark: '#1D3027',
  // Text
  textPrimary: '#24332B',
  textSecondary: '#5C6B62',
  textMuted: '#8A958D',
  // Semantic states
  success: '#3E9B5C',
  warning: '#E8B63C',
  error: '#D94F4F',
  info: '#3E7BB8',
  // Effects
  overlay: 'rgba(10, 18, 14, 0.6)',
  shadow: 'rgba(10, 18, 14, 0.35)',
} as const;

/** Spacing scale in pixels (numeric tokens, 1 = 4px, 2 = 8px, ...). */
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

/** Raw spacing values for iteration (4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64). */
export const SPACING_SCALE = [4, 8, 12, 16, 20, 24, 32, 40, 48, 56, 64] as const;

/** Border radius scale in pixels; `full` renders a pill/circle. */
export const RADIUS = {
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  '2xl': 24,
  full: 9999,
} as const;

/** Font size scale in pixels. */
export const FONT_SIZES = {
  xs: 10,
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  '2xl': 20,
  '3xl': 24,
  '4xl': 28,
  '5xl': 32,
  '6xl': 40,
  '7xl': 48,
} as const;

/** Font weight scale. */
export const FONT_WEIGHTS = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
  extrabold: 800,
} as const;

/** Box-shadow definitions (CSS `box-shadow` values). */
export const SHADOWS = {
  none: 'none',
  xs: '0 1px 2px rgba(10, 18, 14, 0.08)',
  sm: '0 1px 3px rgba(10, 18, 14, 0.12), 0 1px 2px rgba(10, 18, 14, 0.06)',
  md: '0 4px 8px rgba(10, 18, 14, 0.14), 0 2px 4px rgba(10, 18, 14, 0.08)',
  lg: '0 10px 16px rgba(10, 18, 14, 0.16), 0 4px 6px rgba(10, 18, 14, 0.10)',
  xl: '0 20px 28px rgba(10, 18, 14, 0.22), 0 10px 10px rgba(10, 18, 14, 0.12)',
  overlay: '0 4px 24px rgba(10, 18, 14, 0.35)',
} as const;

/** UI animation durations in milliseconds. */
export const ANIMATION = {
  instant: 0,
  fast: 100,
  quick: 150,
  normal: 300,
  slow: 500,
  slower: 800,
  slowest: 1200,
  pageTransition: 300,
  modalIn: 250,
  modalOut: 200,
  toastIn: 300,
  toastOut: 250,
} as const;

/** Z-index scale for stacking contexts. */
export const Z_INDEX = {
  base: 0,
  tile: 1,
  tileSelected: 10,
  hintGlow: 20,
  boardOverlay: 50,
  header: 100,
  sidebar: 200,
  modalBackdrop: 900,
  modal: 1000,
  toast: 1100,
  tutorial: 1200,
} as const;

/** Responsive breakpoints in pixels. */
export const BREAKPOINTS = {
  mobile: 480,
  tablet: 768,
  desktop: 1024,
  wide: 1280,
} as const;

/** Precomputed CSS media queries derived from BREAKPOINTS. */
export const MEDIA_QUERIES = {
  mobileDown: `(max-width: ${BREAKPOINTS.mobile - 1}px)`,
  tabletUp: `(min-width: ${BREAKPOINTS.tablet}px)`,
  desktopUp: `(min-width: ${BREAKPOINTS.desktop}px)`,
  wideUp: `(min-width: ${BREAKPOINTS.wide}px)`,
} as const;

/**
 * Safe-area insets. The numeric values are fallbacks for environments
 * without safe-area support; the `*Css` values are ready-to-use CSS
 * `env()` expressions for `padding`/`inset` declarations.
 */
export const SAFE_AREA = {
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
  topCss: 'env(safe-area-inset-top, 0px)',
  rightCss: 'env(safe-area-inset-right, 0px)',
  bottomCss: 'env(safe-area-inset-bottom, 0px)',
  leftCss: 'env(safe-area-inset-left, 0px)',
} as const;
