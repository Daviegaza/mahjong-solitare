import styles from './LevelProgress.module.css';

/** XP needed to advance from a given level to the next one. */
export const XP_PER_LEVEL_BASE = 100;
export const XP_PER_LEVEL_GROWTH = 50;

export const xpRequiredForNextLevel = (level: number): number =>
  XP_PER_LEVEL_BASE + (level - 1) * XP_PER_LEVEL_GROWTH;

export interface LevelProgressProps {
  level: number;
  currentXp: number;
  /** Whether to render the "current / required XP" text. */
  showLabel?: boolean;
}

export function LevelProgress({ level, currentXp, showLabel = true }: LevelProgressProps) {
  const required = Math.max(1, xpRequiredForNextLevel(level));
  const progress = Math.min(1, Math.max(0, currentXp / required));
  const percent = Math.round(progress * 100);

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <span className={styles.levelBadge}>Lv {level}</span>
        {showLabel && (
          <span className={styles.xpText}>
            {currentXp.toLocaleString()} / {required.toLocaleString()} XP
          </span>
        )}
      </div>
      <div
        className={styles.track}
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Level ${level} progress`}
      >
        <div className={styles.fill} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
