import type { LayoutCategory, LayoutDifficulty } from '@/types';

// ─── Layout Registry ────────────────────────────────────────────────────────
// Lightweight metadata for layouts known to the game. Full layout definitions
// (tile positions) live elsewhere; pages only need names/difficulty for
// display, so this registry is intentionally minimal.

export interface LayoutMeta {
  id: string;
  name: string;
  difficulty: LayoutDifficulty;
  category: LayoutCategory;
  estimatedMinutes: number;
  previewColor: string;
}

export const LAYOUTS: LayoutMeta[] = [
  { id: 'beginner-flat', name: 'Beginner Flat', difficulty: 'beginner', category: 'beginner', estimatedMinutes: 4, previewColor: '#27ae60' },
  { id: 'mini-turtle', name: 'Mini Turtle', difficulty: 'beginner', category: 'animal', estimatedMinutes: 4, previewColor: '#4caf50' },
  { id: 'butterfly', name: 'Butterfly', difficulty: 'easy', category: 'animal', estimatedMinutes: 5, previewColor: '#e91e63' },
  { id: 'classic-stack', name: 'Classic Stack', difficulty: 'medium', category: 'classic', estimatedMinutes: 6, previewColor: '#c9a84c' },
  { id: 'turtle', name: 'Turtle', difficulty: 'medium', category: 'animal', estimatedMinutes: 8, previewColor: '#4caf50' },
  { id: 'heart', name: 'Heart', difficulty: 'easy', category: 'structure', estimatedMinutes: 5, previewColor: '#e74c3c' },
  { id: 'temple', name: 'Temple', difficulty: 'hard', category: 'structure', estimatedMinutes: 7, previewColor: '#8d6e63' },
  { id: 'spiral', name: 'Spiral', difficulty: 'medium', category: 'structure', estimatedMinutes: 6, previewColor: '#3498db' },
  { id: 'bridge', name: 'Bridge', difficulty: 'hard', category: 'structure', estimatedMinutes: 7, previewColor: '#8e44ad' },
  { id: 'pyramid', name: 'Pyramid', difficulty: 'hard', category: 'structure', estimatedMinutes: 8, previewColor: '#f39c12' },
  { id: 'pagoda', name: 'Pagoda', difficulty: 'expert', category: 'structure', estimatedMinutes: 8, previewColor: '#e67e22' },
  { id: 'fortress', name: 'Fortress', difficulty: 'expert', category: 'structure', estimatedMinutes: 8, previewColor: '#5c6bc0' },
  { id: 'fish', name: 'Fish', difficulty: 'medium', category: 'animal', estimatedMinutes: 6, previewColor: '#2196f3' },
  { id: 'dragon', name: 'Dragon', difficulty: 'master', category: 'boss', estimatedMinutes: 9, previewColor: '#f44336' },
];

const FALLBACK_LAYOUT: LayoutMeta = {
  id: 'classic-stack',
  name: 'Classic Stack',
  difficulty: 'medium',
  category: 'classic',
  estimatedMinutes: 6,
  previewColor: '#c9a84c',
};

/** Looks up layout metadata, falling back to the classic stack. */
export function getLayoutMeta(layoutId: string): LayoutMeta {
  return LAYOUTS.find((layout) => layout.id === layoutId) ?? FALLBACK_LAYOUT;
}

/** Picks a random layout from the catalog (used by Quick Play). */
export function getRandomLayout(): LayoutMeta {
  return LAYOUTS[Math.floor(Math.random() * LAYOUTS.length)];
}

export const DIFFICULTY_LABELS: Record<LayoutDifficulty, string> = {
  beginner: 'Beginner',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
  master: 'Master',
};

export const DIFFICULTY_COLORS: Record<LayoutDifficulty, string> = {
  beginner: '#27ae60',
  easy: '#3498db',
  medium: '#f39c12',
  hard: '#e67e22',
  expert: '#e74c3c',
  master: '#8e44ad',
};

export function getDifficultyLabel(difficulty: LayoutDifficulty): string {
  return DIFFICULTY_LABELS[difficulty];
}

export function getDifficultyColor(difficulty: LayoutDifficulty): string {
  return DIFFICULTY_COLORS[difficulty];
}
