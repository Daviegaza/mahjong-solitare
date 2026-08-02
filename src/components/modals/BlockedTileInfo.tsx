import { useEffect, useMemo } from 'react';
import type { CSSProperties } from 'react';
import { motion } from 'framer-motion';
import { Lock, X } from 'lucide-react';
import type { PlacedTile } from '@/types';
import { TILE } from '@/constants';
import {
  getBlockingTiles,
  isLeftBlocked,
  isRightBlocked,
  isTileCovered,
} from '@/engine/availability';
import styles from './BlockedTileInfo.module.css';

export interface BlockedTileInfoProps {
  /** The tapped (blocked) tile; renders nothing when null. */
  tile: PlacedTile | null;
  /** All placed tiles, used to compute the blocking tiles via the engine. */
  allTiles: PlacedTile[];
  onClose: () => void;
}

interface BlockReason {
  title: string;
  detail: string;
}

/**
 * Small popup shown near a blocked tile explaining why it cannot be matched.
 * Blockers are computed with the engine's `getBlockingTiles`, and the reason
 * is derived from `isTileCovered` / `isLeftBlocked` / `isRightBlocked`
 * ("Blocked by tile above", "Blocked on both sides", ...). Render this inside
 * the board container so the popup positions itself next to the tile.
 * Dismissed with the close button or the Escape key.
 */
export function BlockedTileInfo({ tile, allTiles, onClose }: BlockedTileInfoProps) {
  const blockers = useMemo(
    () => (tile && !tile.removed ? getBlockingTiles(tile, allTiles) : []),
    [tile, allTiles],
  );

  const reason = useMemo<BlockReason | null>(() => {
    if (!tile || tile.removed || blockers.length === 0) return null;

    const covered = isTileCovered(tile, allTiles);
    const left = isLeftBlocked(tile, allTiles);
    const right = isRightBlocked(tile, allTiles);

    if (covered) {
      return {
        title: 'Blocked by tile above',
        detail: 'A tile on a higher layer is covering it. Clear the tiles above first.',
      };
    }
    if (left && right) {
      return {
        title: 'Blocked on both sides',
        detail: 'Tiles overlap its left and right edges. Clear those tiles first.',
      };
    }
    if (left) {
      return {
        title: 'Blocked on the left',
        detail: 'A tile overlaps its left edge. Clear that tile first.',
      };
    }
    if (right) {
      return {
        title: 'Blocked on the right',
        detail: 'A tile overlaps its right edge. Clear that tile first.',
      };
    }
    return {
      title: 'Tile is blocked',
      detail: 'This tile cannot be matched right now.',
    };
  }, [tile, allTiles, blockers]);

  useEffect(() => {
    if (!tile) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [tile, onClose]);

  if (!tile || tile.removed || !reason) return null;

  // Flip the popup below the tile when it sits near the top of the board.
  const flipBelow = tile.position.y < TILE.HEIGHT * 2;
  const style: CSSProperties = flipBelow
    ? { left: tile.position.x + TILE.WIDTH / 2, top: tile.position.y + TILE.HEIGHT + 10 }
    : { left: tile.position.x + TILE.WIDTH / 2, top: tile.position.y - 10 };

  return (
    <motion.div
      className={`${styles.popup} ${flipBelow ? styles.popupBelow : styles.popupAbove}`}
      style={style}
      role="dialog"
      aria-label="Why this tile is blocked"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      <div className={styles.arrow} aria-hidden="true" />
      <div className={styles.header}>
        <Lock size={16} className={styles.icon} aria-hidden="true" />
        <p className={styles.title}>{reason.title}</p>
        <button type="button" className={styles.close} onClick={onClose} aria-label="Close">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <p className={styles.detail}>{reason.detail}</p>
      {blockers.length > 0 && (
        <p className={styles.blockers} aria-hidden="true">
          {blockers.length} blocking tile{blockers.length > 1 ? 's' : ''}
        </p>
      )}
    </motion.div>
  );
}
