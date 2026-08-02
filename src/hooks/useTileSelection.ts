import { useCallback, useEffect, useMemo, useRef } from 'react';
import { findBestHint } from '@/engine/hints';
import { useGameStore } from '@/stores/useGameStore';
import type { GameSession } from '@/types';

/**
 * Tile selection logic for Mahjong Solitaire.
 *
 * Selection and matching state live in the game store (`useGameStore`):
 * `selectTile` delegates to the store (which validates freedom and matching
 * and clears the selection), and this hook translates a successful match
 * into `onPairMatched(t1, t2)`.
 *
 * `hintPair` returns the store's current hint highlight (set by
 * `useHint()`) or, as a fallback, the engine's best available hint computed
 * from the session.
 */
export function useTileSelection(
  session: GameSession | null,
  onPairMatched: (t1: string, t2: string) => void,
): {
  selectedTileId: string | null;
  selectTile: (tileId: string) => void;
  deselect: () => void;
  hintPair: { t1: string; t2: string } | null;
} {
  const selectedTileId = useGameStore((state) => state.selectedTileId);
  const hintHighlight = useGameStore((state) => state.hintHighlight);
  const storeSelectTile = useGameStore((state) => state.selectTile);
  const clearSelection = useGameStore((state) => state.deselectTile);

  const onPairMatchedRef = useRef(onPairMatched);
  useEffect(() => {
    onPairMatchedRef.current = onPairMatched;
  }, [onPairMatched]);

  const selectTile = useCallback(
    (tileId: string) => {
      const previous = selectedTileId;
      storeSelectTile(tileId);
      // The store handles pair removal internally.
      // If the store selected a different tile after calling selectTile,
      // it means a match was made (selectedTileId was cleared).
      const currentAfter = useGameStore.getState().selectedTileId;
      if (previous && currentAfter === null && tileId !== previous) {
        onPairMatchedRef.current(previous, tileId);
      }
    },
    [selectedTileId, storeSelectTile],
  );

  const deselect = useCallback(() => clearSelection(), [clearSelection]);

  const hintPair = useMemo<{ t1: string; t2: string } | null>(() => {
    if (hintHighlight) return { t1: hintHighlight.tile1Id, t2: hintHighlight.tile2Id };
    if (!session) return null;
    const hint = findBestHint(session.tiles);
    return hint ? { t1: hint.tile1Id, t2: hint.tile2Id } : null;
  }, [hintHighlight, session]);

  return { selectedTileId, selectTile, deselect, hintPair };
}
