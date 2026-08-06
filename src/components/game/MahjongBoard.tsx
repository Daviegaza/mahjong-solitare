// ─── Mahjong Board ─────────────────────────────────────────
// Renders every placed tile at its layout position with correct
// 3D layering. Positions come from the layout in base tile units
// (60 x 72); the board scales positions and tile sizes directly
// via the `scale` prop (layout-math zoom) so text stays crisp at
// any zoom level, and applies `offsetX/offsetY` as a pan
// transform. When embedded in a `BoardViewport`, leave `scale`
// at 1 and the offsets at 0 — the viewport owns zoom/pan.

import { memo, useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { PlacedTile, TileState } from '@/types';
import { TILE_HEIGHT, TILE_WIDTH } from '@/engine/availability';
import { getFreeTiles } from '@/engine/availability';
import { MahjongTile } from '@/components/tiles/MahjongTile';
import styles from './MahjongBoard.module.css';

/**
 * One "pair cleared" celebration: the two tiles slide into their shared
 * midpoint, a flash fires at impact and the points float up from there.
 * Owned by the page (which knows the score delta); the board only knows
 * where the tiles are.
 */
export interface MatchFx {
  /** Changes on every match so the animation restarts (used as a React key). */
  id: number;
  tile1Id: string;
  tile2Id: string;
  /** Points earned, rendered as the floating "+N" popup. */
  points: number;
}

export interface MahjongBoardProps {
  tiles: PlacedTile[];
  selectedTileId: string | null;
  hintHighlight: { tile1Id: string; tile2Id: string } | null;
  onTileClick: (tileId: string) => void;
  /** Zoom factor for the layout (defaults to 1 inside a BoardViewport). */
  scale?: number;
  /** Pan offset in pixels, applied as a transform on the board container. */
  offsetX?: number;
  offsetY?: number;
  largePrint?: boolean;
  highContrast?: boolean;
  reducedMotion?: boolean;
  /** Subtle glow on free tiles (matches the "show available" setting). */
  showAvailableGlow?: boolean;
  /** Active pair-cleared celebration, or null. */
  matchFx?: MatchFx | null;
}

/** Base z-index for tiles; higher layers stack above (matches --z-tile). */
const BASE_Z = 10;

function getTileState(
  placed: PlacedTile,
  freeTileIds: ReadonlySet<string>,
  selectedTileId: string | null,
  hintHighlight: { tile1Id: string; tile2Id: string } | null,
): TileState {
  if (placed.removed) return 'matched';
  if (placed.tile.id === selectedTileId) return 'selected';
  if (
    hintHighlight &&
    (hintHighlight.tile1Id === placed.tile.id || hintHighlight.tile2Id === placed.tile.id)
  ) {
    return 'hint-highlight';
  }
  return freeTileIds.has(placed.tile.id) ? 'free' : 'blocked';
}

interface TileItemProps {
  placed: PlacedTile;
  minX: number;
  minY: number;
  scale: number;
  state: TileState;
  onTileClick: (tileId: string) => void;
  largePrint?: boolean;
  highContrast?: boolean;
  reducedMotion?: boolean;
  showAvailableGlow?: boolean;
  /** Offset (px) this tile travels toward the pair midpoint, or null. */
  converge?: { dx: number; dy: number } | null;
}

/**
 * One tile, memoized so selection/hint changes only re-render the
 * affected tiles instead of the whole board.
 */
const TileItem = memo(function TileItem({
  placed,
  minX,
  minY,
  scale,
  state,
  onTileClick,
  largePrint,
  highContrast,
  reducedMotion,
  showAvailableGlow,
  converge,
}: TileItemProps) {
  const raised = state === 'selected' || state === 'hint-highlight';
  const style: CSSProperties = {
    left: (placed.position.x - minX) * scale,
    top: (placed.position.y - minY) * scale,
    // Converging tiles rise above the rest of the board so the flash reads.
    zIndex: BASE_Z + placed.position.z + (raised ? 1 : 0) + (converge ? 40 : 0),
    pointerEvents: state === 'matched' ? 'none' : undefined,
  };
  if (converge) {
    (style as Record<string, unknown>)['--converge-x'] = `${converge.dx}px`;
    (style as Record<string, unknown>)['--converge-y'] = `${converge.dy}px`;
  }
  return (
    <div
      className={`${styles.tileSlot} ${converge ? styles.converging : ''}`}
      style={style}
    >
      <MahjongTile
        tile={placed}
        state={state}
        scale={scale}
        onClick={onTileClick}
        largePrint={largePrint}
        highContrast={highContrast}
        reducedMotion={reducedMotion}
        showGlow={showAvailableGlow && state === 'free'}
      />
    </div>
  );
});

export function MahjongBoard({
  tiles,
  selectedTileId,
  hintHighlight,
  onTileClick,
  scale = 1,
  offsetX = 0,
  offsetY = 0,
  largePrint = false,
  highContrast = false,
  reducedMotion = false,
  showAvailableGlow = false,
  matchFx = null,
}: MahjongBoardProps) {
  const freeTileIds = useMemo(
    () => new Set(getFreeTiles(tiles).map((t) => t.tile.id)),
    [tiles],
  );

  // Group by layer and sort bottom (z=0) to top so the DOM order is stable.
  const layers = useMemo(() => {
    const byZ = new Map<number, PlacedTile[]>();
    for (const placed of tiles) {
      const z = placed.position.z;
      const group = byZ.get(z);
      if (group) group.push(placed);
      else byZ.set(z, [placed]);
    }
    return [...byZ.entries()].sort(([a], [b]) => a - b);
  }, [tiles]);

  // Board footprint from the min/max x/y of all positions (removed tiles
  // included, so the board does not shrink while matches animate out).
  const bounds = useMemo(() => {
    if (tiles.length === 0) return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const placed of tiles) {
      const { x, y } = placed.position;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
    return { minX, minY, maxX, maxY };
  }, [tiles]);

  const containerStyle = useMemo<CSSProperties>(
    () => ({
      width: (bounds.maxX - bounds.minX + TILE_WIDTH) * scale,
      height: (bounds.maxY - bounds.minY + TILE_HEIGHT) * scale,
      transform: `translate(${offsetX}px, ${offsetY}px)`,
      transformOrigin: '0 0',
      willChange: 'transform',
    }),
    [bounds, scale, offsetX, offsetY],
  );

  /**
   * Geometry for the active match celebration: where each of the two tiles
   * has to travel and where the flash / points popup lands. Everything is in
   * slot-origin space (the same space `left`/`top` use), so the deltas stay
   * correct at any responsive tile size.
   */
  const fx = useMemo(() => {
    if (!matchFx) return null;
    const first = tiles.find((placed) => placed.tile.id === matchFx.tile1Id);
    const second = tiles.find((placed) => placed.tile.id === matchFx.tile2Id);
    if (!first || !second) return null;

    const toSlot = (placed: PlacedTile) => ({
      x: (placed.position.x - bounds.minX) * scale,
      y: (placed.position.y - bounds.minY) * scale,
    });
    const a = toSlot(first);
    const b = toSlot(second);
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };

    return {
      mid,
      offsets: new Map<string, { dx: number; dy: number }>([
        [matchFx.tile1Id, { dx: mid.x - a.x, dy: mid.y - a.y }],
        [matchFx.tile2Id, { dx: mid.x - b.x, dy: mid.y - b.y }],
      ]),
    };
  }, [matchFx, tiles, bounds.minX, bounds.minY, scale]);

  return (
    <div className={styles.board} style={containerStyle} role="group" aria-label="Mahjong solitaire board">
      {layers.map(([z, layerTiles]) =>
        layerTiles.map((placed) => (
          <TileItem
            key={placed.tile.id}
            placed={placed}
            minX={bounds.minX}
            minY={bounds.minY}
            scale={scale}
            state={getTileState(placed, freeTileIds, selectedTileId, hintHighlight)}
            onTileClick={onTileClick}
            largePrint={largePrint}
            highContrast={highContrast}
            reducedMotion={reducedMotion}
            showAvailableGlow={showAvailableGlow}
            converge={reducedMotion ? null : fx?.offsets.get(placed.tile.id) ?? null}
          />
        )),
      )}

      {matchFx && fx && (
        <div
          key={matchFx.id}
          className={styles.matchFx}
          style={
            {
              left: fx.mid.x,
              top: fx.mid.y,
              '--fx-scale': scale,
            } as CSSProperties
          }
          aria-hidden="true"
        >
          {!reducedMotion && <span className={styles.matchFlash} />}
          <span className={`${styles.matchPoints} ${reducedMotion ? styles.matchPointsStatic : ''}`}>
            +{matchFx.points.toLocaleString()}
          </span>
        </div>
      )}
    </div>
  );
}

MahjongBoard.displayName = 'MahjongBoard';
