import React from 'react';
import { Pause, Lightbulb, Shuffle, Undo2 } from 'lucide-react';
import { formatTime } from '@/utils';
import styles from './GameToolbar.module.css';

interface GameToolbarProps {
  score: number;
  elapsedMs: number;
  pairsRemaining: number;
  totalPairs: number;
  hintsRemaining: number;
  shufflesRemaining: number;
  canUndo: boolean;
  comboLabel: string;
  onPause: () => void;
  onHint: () => void;
  onShuffle: () => void;
  onUndo: () => void;
}

export const GameToolbar: React.FC<GameToolbarProps> = ({
  score,
  elapsedMs,
  pairsRemaining,
  totalPairs,
  hintsRemaining,
  shufflesRemaining,
  canUndo,
  comboLabel,
  onPause,
  onHint,
  onShuffle,
  onUndo,
}) => {
  // Zen mode grants effectively unlimited resources — render them as ∞.
  const hintDisplay = hintsRemaining > 999 ? '∞' : String(hintsRemaining);
  const shuffleDisplay = shufflesRemaining > 999 ? '∞' : String(shufflesRemaining);

  return (
    <div className={styles.toolbar}>
      <div className={styles.left}>
        <button className={styles.iconBtn} onClick={onPause} aria-label="Pause">
          <Pause size={20} />
        </button>
        <div className={styles.stat}>
          <span className={styles.statValue}>{score.toLocaleString()}</span>
          <span className={styles.statLabel}>Score</span>
        </div>
      </div>

      <div className={styles.center}>
        <div className={styles.timer}>
          <span className={styles.timerValue}>{formatTime(elapsedMs)}</span>
        </div>
        <div className={styles.pairCount}>
          <span className={styles.pairValue}>{pairsRemaining}</span>
          <span className={styles.pairLabel}>/{totalPairs} pairs</span>
        </div>
        {comboLabel && (
          <span className={styles.comboMini}>{comboLabel}</span>
        )}
      </div>

      <div className={styles.right}>
        <button
          className={styles.iconBtn}
          onClick={onHint}
          aria-label={`Hint (${hintDisplay} remaining)`}
          disabled={hintsRemaining <= 0}
        >
          <Lightbulb size={18} />
          <span className={styles.badge}>{hintDisplay}</span>
        </button>
        <button
          className={styles.iconBtn}
          onClick={onShuffle}
          aria-label={`Shuffle (${shuffleDisplay} remaining)`}
          disabled={shufflesRemaining <= 0}
        >
          <Shuffle size={18} />
          <span className={styles.badge}>{shuffleDisplay}</span>
        </button>
        <button
          className={styles.iconBtn}
          onClick={onUndo}
          aria-label="Undo"
          disabled={!canUndo}
        >
          <Undo2 size={18} />
        </button>
      </div>
    </div>
  );
};
