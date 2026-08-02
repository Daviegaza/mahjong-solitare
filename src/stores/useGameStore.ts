// ─── Game Store (re-export) ───────────────────────────────────────────────────
// The full active-game store lives in `./gameStore`. This module re-exports it
// under the `useGameStore` name so existing consumers (hooks, components) keep
// a single shared store instance.

export { useGameStore } from './gameStore';
export type { GameState, HintPair } from './gameStore';
