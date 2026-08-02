import type { GameMode, LayoutDifficulty } from '@/types';
import styles from './GameModeCard.module.css';

export interface GameModeCardProps {
  mode: GameMode;
  name: string;
  description: string;
  /** Emoji icon for the mode. */
  icon: string;
  difficulty: LayoutDifficulty;
  locked: boolean;
  /** Optional best result line, e.g. "Best: 12,450 pts". */
  bestResult?: string;
  onSelect: (mode: GameMode) => void;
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

export function GameModeCard({
  mode,
  name,
  description,
  icon,
  difficulty,
  locked,
  bestResult,
  onSelect,
}: GameModeCardProps) {
  return (
    <button
      type="button"
      className={styles.card}
      onClick={() => onSelect(mode)}
      disabled={locked}
      aria-label={locked ? `${name}, locked` : `${name}, ${DIFFICULTY_LABEL[difficulty]} difficulty`}
    >
      <span className={styles.icon} aria-hidden="true">
        {icon}
      </span>
      <span className={styles.info}>
        <span className={styles.titleRow}>
          <span className={styles.name}>{name}</span>
          <span className={`${styles.difficulty} ${DIFFICULTY_CLASS[difficulty]}`}>
            {DIFFICULTY_LABEL[difficulty]}
          </span>
        </span>
        <span className={styles.description}>{description}</span>
        {bestResult && <span className={styles.bestResult}>{bestResult}</span>}
      </span>
      {locked && (
        <span className={styles.lock} aria-hidden="true">
          🔒
        </span>
      )}
    </button>
  );
}
