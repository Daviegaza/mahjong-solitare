// ─── Mahjong Tile ─────────────────────────────────────────
// The single tile: chrome (border, 3D depth edges, layer shadow,
// state styling) around a `TileFace`. The board positions tiles
// absolutely; this component only renders itself at the scaled
// size (`--tile-scale` × the responsive `--tile-width/--tile-height`
// CSS variables) and applies the layer lift + shadow via
// `--tile-layer`.

import { useCallback } from 'react';
import type { CSSProperties } from 'react';
import type { PlacedTile, TileState } from '@/types';
import { describeTileKind, TileFace } from './TileFace';
import styles from './MahjongTile.module.css';

export interface MahjongTileProps {
  tile: PlacedTile;
  state: TileState;
  onClick: (tileId: string) => void;
  /** Multiplier applied to the base --tile-width/--tile-height. */
  scale: number;
  largePrint?: boolean;
  highContrast?: boolean;
  reducedMotion?: boolean;
  /** Subtle gold glow on free tiles (matches a "show available" setting). */
  showGlow?: boolean;
}

const STATE_LABEL: Record<TileState, string> = {
  free: 'free, selectable',
  blocked: 'blocked',
  selected: 'selected',
  'hint-highlight': 'highlighted as a hint',
  matched: 'matched',
};

const STATE_CLASS: Record<TileState, string> = {
  free: styles.free,
  blocked: styles.blocked,
  selected: styles.selected,
  'hint-highlight': styles.hintHighlight,
  matched: styles.matched,
};

export function MahjongTile({
  tile,
  state,
  onClick,
  scale,
  largePrint = false,
  highContrast = false,
  reducedMotion = false,
  showGlow = false,
}: MahjongTileProps) {
  const handleClick = useCallback(() => {
    onClick(tile.tile.id);
  }, [onClick, tile.tile.id]);

  const interactive = state === 'free' || state === 'selected' || state === 'hint-highlight';

  const className = [
    styles.tile,
    STATE_CLASS[state],
    largePrint ? styles.largePrint : '',
    highContrast ? styles.highContrast : '',
    reducedMotion ? styles.noPulse : '',
    showGlow && state === 'free' ? styles.glow : '',
  ]
    .filter(Boolean)
    .join(' ');

  const style = {
    '--tile-scale': scale,
    '--tile-layer': tile.position?.z ?? 0,
  } as CSSProperties;

  return (
    <button
      type="button"
      className={className}
      style={style}
      onClick={handleClick}
      disabled={!interactive}
      aria-label={`${describeTileKind(tile.tile)}, ${STATE_LABEL[state]}`}
      data-state={state}
      data-tile-id={tile.tile.id}
    >
      <TileFace tile={tile.tile} largePrint={largePrint} highContrast={highContrast} />
      <span className={styles.copyIndex} aria-hidden="true">
        {tile.tile.copyIndex + 1}
      </span>
    </button>
  );
}

MahjongTile.displayName = 'MahjongTile';
