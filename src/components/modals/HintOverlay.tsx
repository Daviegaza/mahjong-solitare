import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Hint, PlacedTile } from '@/types';
import { TILE } from '@/constants';
import styles from './HintOverlay.module.css';

export interface HintOverlayProps {
  /** Active hint pair; renders no indicators when null. */
  hint: Hint | null;
  /** All placed tiles; used to resolve hint tile ids into positions. */
  tiles: PlacedTile[];
}

/**
 * Subtle highlight over the hinted pair (pulsing gold rings plus corner
 * sparkles). Renders an absolutely-positioned, pointer-transparent layer in
 * the board's coordinate space — mount it inside the board container so
 * `left/top` align with the tiles (logical units scaled by TILE.WIDTH/
 * TILE.HEIGHT). Purely decorative: `aria-hidden` so assistive tech is not
 * disrupted.
 */
export function HintOverlay({ hint, tiles }: HintOverlayProps) {
  const hinted = useMemo(() => {
    if (!hint) return [];
    return [hint.tile1Id, hint.tile2Id]
      .map((id) => tiles.find((t) => t.tile.id === id))
      .filter((t): t is PlacedTile => Boolean(t && !t.removed));
  }, [hint, tiles]);

  return (
    <div className={styles.layer} aria-hidden="true">
      <AnimatePresence>
        {hinted.map((t) => (
          <motion.div
            key={t.tile.id}
            className={styles.indicator}
            style={{ left: t.position.x, top: t.position.y, width: TILE.WIDTH, height: TILE.HEIGHT }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ duration: 0.25 }}
          >
            <span className={styles.ring} />
            <span className={styles.sparkle} />
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
