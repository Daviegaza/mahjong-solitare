// ─── Mahjong Solitaire Game Engine ───────────────────────────────────────────
// Public facade for the engine. Everything is re-exported from the module
// entry points so consumers can import from '@/engine' (or the submodules).

export * from '@/engine/availability';
export * from '@/engine/matching';
export * from '@/engine/generation';
export * from '@/engine/solvability';
export * from '@/engine/shuffle';
export * from '@/engine/hints';
export * from '@/engine/scoring';
export * from '@/engine/persistence';
export * from '@/engine/daily';
