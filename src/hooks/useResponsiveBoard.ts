import { useEffect, useMemo, useState } from 'react';
import type { RefObject } from 'react';
import type { TilePosition } from '@/types';

/** Base tile dimensions in px (matches the engine's tile constants). */
const TILE_WIDTH = 60;
const TILE_HEIGHT = 72;
/** Fraction of the container the board is allowed to fill. */
const FIT_PADDING = 0.94;
const MIN_SCALE = 0.25;
const MAX_SCALE = 1.6;

interface ContainerSize {
  width: number;
  height: number;
}

/**
 * Measures the container (via ResizeObserver) and computes how the board
 * should be sized to fit:
 * - `boardWidth`/`boardHeight`: footprint of the layout in tile units.
 * - `tileSize`: base tile dimensions before scaling.
 * - `scale`: uniform factor that fits the board inside the container.
 * - `isPortrait`: whether the container is taller than wide.
 */
export function useResponsiveBoard(
  containerRef: RefObject<HTMLDivElement>,
  positions: TilePosition[],
): {
  tileSize: { width: number; height: number };
  boardWidth: number;
  boardHeight: number;
  scale: number;
  isPortrait: boolean;
} {
  const [containerSize, setContainerSize] = useState<ContainerSize>({ width: 0, height: 0 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setContainerSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    observer?.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [containerRef]);

  const { boardWidth, boardHeight } = useMemo(() => {
    if (positions.length === 0) return { boardWidth: 0, boardHeight: 0 };
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const position of positions) {
      if (position.x < minX) minX = position.x;
      if (position.x > maxX) maxX = position.x;
      if (position.y < minY) minY = position.y;
      if (position.y > maxY) maxY = position.y;
    }
    return { boardWidth: maxX - minX + 1, boardHeight: maxY - minY + 1 };
  }, [positions]);

  const isPortrait = containerSize.height > containerSize.width;

  const scale = useMemo(() => {
    if (
      boardWidth === 0 ||
      boardHeight === 0 ||
      containerSize.width <= 0 ||
      containerSize.height <= 0
    ) {
      return 1;
    }
    const fitScale = Math.min(
      (containerSize.width * FIT_PADDING) / (boardWidth * TILE_WIDTH),
      (containerSize.height * FIT_PADDING) / (boardHeight * TILE_HEIGHT),
    );
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, fitScale));
  }, [boardWidth, boardHeight, containerSize]);

  return {
    tileSize: { width: TILE_WIDTH, height: TILE_HEIGHT },
    boardWidth,
    boardHeight,
    scale,
    isPortrait,
  };
}
