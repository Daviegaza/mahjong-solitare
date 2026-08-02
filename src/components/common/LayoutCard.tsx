import type { LayoutDefinition, LayoutDifficulty } from '@/types';
import styles from './LayoutCard.module.css';

export interface LayoutCardProps {
  layout: LayoutDefinition;
  bestTime?: number | null;
  bestScore?: number;
  completed: boolean;
  /** Stars earned, 0-3. */
  stars: number;
  locked: boolean;
  /** Reward multiplier for the layout (e.g. ×1.5), shown as a badge. */
  rewardMultiplier?: number;
  onSelect: (layout: LayoutDefinition) => void;
}

const DIFFICULTY_LABEL: Record<LayoutDifficulty, string> = {
  beginner: 'Beginner',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
  master: 'Master',
};

const DIFFICULTY_CLASS: Record<LayoutDifficulty, string> = {
  beginner: styles.difficultyBeginner,
  easy: styles.difficultyEasy,
  medium: styles.difficultyMedium,
  hard: styles.difficultyHard,
  expert: styles.difficultyExpert,
  master: styles.difficultyMaster,
};

const MAX_STARS = 3;

/** mm:ss from milliseconds. */
const formatTime = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
};

export function LayoutCard({
  layout,
  bestTime,
  bestScore,
  completed,
  stars,
  locked,
  rewardMultiplier,
  onSelect,
}: LayoutCardProps) {
  const hasBestTime = completed && bestTime !== null && bestTime !== undefined;
  const hasBestScore = completed && bestScore !== undefined && bestScore > 0;
  const earnedStars = Math.min(MAX_STARS, Math.max(0, Math.floor(stars)));

  return (
    <button
      type="button"
      className={styles.card}
      onClick={() => onSelect(layout)}
      disabled={locked}
      aria-label={`${layout.name}, ${DIFFICULTY_LABEL[layout.difficulty]} difficulty${locked ? ', locked' : ''}`}
    >
      <span className={styles.preview} aria-hidden="true">
        <span className={styles.board}>
          {Array.from({ length: 9 }, (_, index) => (
            <span
              key={index}
              className={[
                styles.tile,
                index >= 3 && index <= 5 ? styles.tileRaised : '',
              ]
                .filter((c): c is string => Boolean(c))
                .join(' ')}
              style={{ backgroundColor: layout.previewColor }}
            />
          ))}
        </span>
      </span>

      <span className={styles.info}>
        <span className={styles.nameRow}>
          <span className={styles.name}>{layout.name}</span>
          <span className={`${styles.difficulty} ${DIFFICULTY_CLASS[layout.difficulty]}`}>
            {DIFFICULTY_LABEL[layout.difficulty]}
          </span>
        </span>
        <span className={styles.stats}>
          <span>
            {layout.layers} layers · {layout.tileCount} tiles
          </span>
          {rewardMultiplier !== undefined && rewardMultiplier > 0 && (
            <span className={styles.multiplier}>×{rewardMultiplier}</span>
          )}
          {hasBestTime && <span>Best {formatTime(bestTime)}</span>}
          {hasBestScore && <span>Best {bestScore.toLocaleString()} pts</span>}
        </span>
        <span className={styles.stars} aria-label={`${earnedStars} of ${MAX_STARS} stars`}>
          {Array.from({ length: MAX_STARS }, (_, index) => (
            <span
              key={index}
              className={index < earnedStars ? styles.star : styles.starEmpty}
              aria-hidden="true"
            >
              ★
            </span>
          ))}
          {completed && <span className={styles.completed}>✓ Cleared</span>}
        </span>
      </span>

      {locked && (
        <span className={styles.lockOverlay} aria-hidden="true">
          <span className={styles.lockBadge}>🔒</span>
        </span>
      )}
    </button>
  );
}
