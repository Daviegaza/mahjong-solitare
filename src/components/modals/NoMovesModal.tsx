import { motion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { Flame, Home, Hourglass, RotateCcw, Shuffle, Sparkles, Undo2 } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import styles from './NoMovesModal.module.css';

export interface NoMovesModalProps {
  open: boolean;
  onShuffle: () => void;
  onUndo: () => void;
  onRestart: () => void;
  /** Number of shuffles still available; 0 disables the shuffle option. */
  shufflesRemaining: number;
  /** Whether undoing the last move is possible right now. */
  canUndo: boolean;
  /** Optional dismiss callback (e.g. return to the board). No-op when omitted. */
  onClose?: () => void;
  /**
   * `no-moves` = stuck but still playable; `time-up` = the clock ran out and
   * the round is over. Both use the same "you were this close" framing.
   */
  variant?: 'no-moves' | 'time-up';
  /** Tiles still on the board — drives the proximity headline. */
  tilesRemaining?: number;
  /** Tiles the board started with, for the progress line. */
  totalTiles?: number;
  /** Streak that was just broken (0 = nothing to mourn). */
  streakLost?: number;
  /** Leave the round (shown for `time-up`). */
  onExit?: () => void;
}

const listVariants: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.15 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' } },
};

/** Encouraging copy scaled to how close the board actually was. */
function getEncouragement(tilesRemaining: number, clearedPercent: number): string {
  if (tilesRemaining > 0 && tilesRemaining <= 8) return 'You were one good look away.';
  if (clearedPercent >= 75) return 'Almost the whole garden — one more run finishes it.';
  if (clearedPercent >= 40) return 'Solid progress. The board is still very winnable.';
  return 'Plenty of board left — keep the flow going.';
}

/**
 * Shown when no legal pairs remain, or when a timed round runs out. Never a
 * dead end: the headline reframes the stop as progress ("Only N tiles left!"),
 * the primary action is always the one that keeps the player on the board
 * (shuffle when available), and every path out is one tap away.
 */
export function NoMovesModal({
  open,
  onShuffle,
  onUndo,
  onRestart,
  shufflesRemaining,
  canUndo,
  onClose,
  variant = 'no-moves',
  tilesRemaining = 0,
  totalTiles = 0,
  streakLost = 0,
  onExit,
}: NoMovesModalProps) {
  const timeUp = variant === 'time-up';
  const canShuffle = !timeUp && shufflesRemaining > 0;
  const clearedPercent =
    totalTiles > 0 ? Math.round(((totalTiles - tilesRemaining) / totalTiles) * 100) : 0;

  const headline =
    tilesRemaining > 0
      ? `Only ${tilesRemaining} tiles left!`
      : timeUp
        ? 'So close!'
        : 'No free pairs left.';

  return (
    <Modal
      open={open}
      onClose={onClose ?? (() => undefined)}
      title={timeUp ? "Time's Up!" : 'Stuck — But Not Beaten'}
    >
      <div className={`${styles.iconBadge} ${timeUp ? styles.iconBadgeTime : ''}`} aria-hidden="true">
        {timeUp ? <Hourglass size={28} /> : <Sparkles size={28} />}
      </div>

      <p className={styles.lead}>{headline}</p>

      {totalTiles > 0 && (
        <div className={styles.proximity}>
          <div
            className={styles.proximityTrack}
            role="progressbar"
            aria-label="Board cleared"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={clearedPercent}
          >
            <motion.span
              className={styles.proximityFill}
              initial={{ width: 0 }}
              animate={{ width: `${clearedPercent}%` }}
              transition={{ duration: 0.7, ease: 'easeOut' }}
            />
          </div>
          <span className={styles.proximityValue}>{clearedPercent}% cleared</span>
        </div>
      )}

      <p className={styles.hint}>{getEncouragement(tilesRemaining, clearedPercent)}</p>

      {streakLost > 0 && (
        <p className={styles.streakNote}>
          <Flame size={13} aria-hidden="true" />
          Your {streakLost}-win streak ends here — the next win starts a new one.
        </p>
      )}

      <motion.ul
        className={styles.options}
        variants={listVariants}
        initial="hidden"
        animate="visible"
      >
        {!timeUp && (
          <motion.li variants={itemVariants}>
            <PrimaryButton
              variant="gold"
              fullWidth
              disabled={!canShuffle}
              onClick={onShuffle}
              leftIcon={<Shuffle size={18} aria-hidden="true" />}
            >
              {canShuffle ? `Shuffle Tiles (${shufflesRemaining} left)` : 'Shuffle — None Left'}
            </PrimaryButton>
          </motion.li>
        )}
        {!timeUp && (
          <motion.li variants={itemVariants}>
            <PrimaryButton
              variant="secondary"
              fullWidth
              disabled={!canUndo}
              onClick={onUndo}
              leftIcon={<Undo2 size={18} aria-hidden="true" />}
            >
              Undo Last Move
            </PrimaryButton>
          </motion.li>
        )}
        <motion.li variants={itemVariants}>
          <PrimaryButton
            variant={timeUp ? 'gold' : 'ghost'}
            fullWidth
            onClick={onRestart}
            leftIcon={<RotateCcw size={18} aria-hidden="true" />}
          >
            {timeUp ? 'Try Again' : 'Restart Layout'}
          </PrimaryButton>
        </motion.li>
        {onExit && (
          <motion.li variants={itemVariants}>
            <PrimaryButton
              variant="ghost"
              fullWidth
              onClick={onExit}
              leftIcon={<Home size={18} aria-hidden="true" />}
            >
              Back to Lobby
            </PrimaryButton>
          </motion.li>
        )}
      </motion.ul>
    </Modal>
  );
}
