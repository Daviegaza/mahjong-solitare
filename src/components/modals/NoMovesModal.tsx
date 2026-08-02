import { motion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { AlertTriangle, RotateCcw, Shuffle, Undo2 } from 'lucide-react';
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

/**
 * Shown when no legal pairs remain: offers shuffle (with remaining count),
 * undo of the last move, or a full restart. Options animate in gently with
 * a staggered entrance; the modal itself fades in with a slight scale via
 * the shared Modal.
 */
export function NoMovesModal({
  open,
  onShuffle,
  onUndo,
  onRestart,
  shufflesRemaining,
  canUndo,
  onClose,
}: NoMovesModalProps) {
  const canShuffle = shufflesRemaining > 0;

  return (
    <Modal open={open} onClose={onClose ?? (() => undefined)} title="No More Moves">
      <div className={styles.iconBadge} aria-hidden="true">
        <AlertTriangle size={28} />
      </div>

      <p className={styles.lead}>No more free pairs on the board.</p>
      <p className={styles.hint}>
        Shuffle the remaining tiles, undo your last move, or restart the layout to keep playing.
      </p>

      <motion.ul
        className={styles.options}
        variants={listVariants}
        initial="hidden"
        animate="visible"
      >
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
        <motion.li variants={itemVariants}>
          <PrimaryButton
            variant="ghost"
            fullWidth
            onClick={onRestart}
            leftIcon={<RotateCcw size={18} aria-hidden="true" />}
          >
            Restart Layout
          </PrimaryButton>
        </motion.li>
      </motion.ul>
    </Modal>
  );
}
