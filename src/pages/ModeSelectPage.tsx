import React, { useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { IconButton, PrimaryButton, useToast } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { formatTime } from '@/utils';
import type { GameMode, LayoutDifficulty, PlayerProfile } from '@/types';
import styles from './ModeSelectPage.module.css';

// ─── Mode catalog ───────────────────────────────────────────────────────────

interface ModeOption {
  mode: GameMode;
  name: string;
  description: string;
  icon: string;
  difficulty: LayoutDifficulty;
  unlockLevel: number;
  /** Opens a dedicated screen instead of the layout picker. */
  route?: string;
}

const MODES: readonly ModeOption[] = [
  {
    mode: 'classic',
    name: 'Classic Mode',
    description: 'The timeless original — match every pair at your own pace.',
    icon: '🏯',
    difficulty: 'easy',
    unlockLevel: 1,
  },
  {
    mode: 'quick-play',
    name: 'Quick Play',
    description: 'Small boards for fast, casual rounds. Great for a quick break.',
    icon: '⚡',
    difficulty: 'beginner',
    unlockLevel: 1,
  },
  {
    mode: 'daily-challenge',
    name: 'Daily Challenge',
    description: 'One fresh board every day with objectives and unique rewards.',
    icon: '📅',
    difficulty: 'medium',
    unlockLevel: 1,
    route: '/daily-challenge',
  },
  {
    mode: 'time-attack',
    name: 'Time Attack',
    description: 'Race the clock — clear the board before the timer runs out.',
    icon: '⏱️',
    difficulty: 'hard',
    unlockLevel: 4,
  },
  {
    mode: 'zen',
    name: 'Zen Mode',
    description: 'No timer, no pressure. Unlimited hints and shuffles.',
    icon: '🧘',
    difficulty: 'easy',
    unlockLevel: 2,
  },
  {
    mode: 'limited-shuffle',
    name: 'Limited Shuffle',
    description: 'Only a handful of shuffles — choose every one carefully.',
    icon: '🔀',
    difficulty: 'medium',
    unlockLevel: 3,
  },
  {
    mode: 'memory',
    name: 'Memory Match',
    description: 'The board hides its symbols — match pairs from memory.',
    icon: '🧠',
    difficulty: 'expert',
    unlockLevel: 6,
  },
  {
    mode: 'adventure',
    name: 'Adventure',
    description: 'Journey through regions and challenge the boss levels.',
    icon: '🗺️',
    difficulty: 'medium',
    unlockLevel: 1,
    route: '/adventure',
  },
];

const DIFFICULTY_LABEL: Record<LayoutDifficulty, string> = {
  beginner: 'Beginner',
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
  expert: 'Expert',
  master: 'Master',
};

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' as const } },
};

function ModeCard({
  option,
  level,
  played,
  bestResult,
  onSelect,
}: {
  option: ModeOption;
  level: number;
  played: number;
  bestResult?: string | null;
  onSelect: (option: ModeOption) => void;
}) {
  const locked = level < option.unlockLevel;

  return (
    <motion.button
      type="button"
      variants={itemVariants}
      onClick={() => onSelect(option)}
      disabled={locked}
      aria-label={locked ? `${option.name}, locked until level ${option.unlockLevel}` : option.name}
      className={`glass-panel press-scale ${styles.modeCard}`}
    >
      <div className={styles.cardTop}>
        <div className={styles.iconTile} aria-hidden="true">
          {option.icon}
        </div>
        <span className={styles.cardIndicator} aria-hidden="true">
          {locked ? '🔒' : '›'}
        </span>
      </div>
      <span className={styles.modeName}>{option.name}</span>
      <span className={`${styles.difficulty} ${styles[option.difficulty]}`}>
        {DIFFICULTY_LABEL[option.difficulty]}
      </span>
      <p className={styles.description}>{option.description}</p>
      <p className={`${styles.footerLine} ${bestResult ? styles.hasBest : ''}`}>
        {locked
          ? `Unlocks at level ${option.unlockLevel}`
          : bestResult ?? (played > 0 ? `Played ${played}×` : 'Never played')}
      </p>
    </motion.button>
  );
}

/**
 * Mode selection screen — the hub between the lobby and the layout picker.
 * Presents all eight game modes with difficulty, unlock level and session
 * history, and routes the player to the layout picker (or a dedicated mode
 * screen) when a mode is chosen.
 */
export const ModeSelectPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const player = usePlayerStore((state) => state.player);
  const modeStats = useProgressStore((state) => state.statistics.modeStats);

  // The lobby deep-links here with a suggested mode.
  const initialMode = useMemo(() => {
    const state = location.state as { initialMode?: GameMode } | null;
    return state?.initialMode ?? null;
  }, [location.state]);

  useEffect(() => {
    if (!player) navigate('/profile-setup', { replace: true });
  }, [player, navigate]);

  const level = player?.level ?? 1;

  /** Personal best per mode, shown on the card when available. */
  const bestResultFor = (option: ModeOption, profile: PlayerProfile): string | null => {
    switch (option.mode) {
      case 'classic':
        return profile.bestTime !== null
          ? `Best time ${formatTime(profile.bestTime)}`
          : null;
      case 'time-attack':
        return profile.highestScore > 0
          ? `Best ${profile.highestScore.toLocaleString()} pts`
          : null;
      case 'memory':
        return profile.highestCombo > 0 ? `Best combo ×${profile.highestCombo}` : null;
      case 'adventure':
        return profile.stars > 0 ? `${profile.stars} stars earned` : null;
      default:
        return null;
    }
  };

  const handleSelect = (option: ModeOption) => {
    if (level < option.unlockLevel) {
      toast.warning(`Reach level ${option.unlockLevel} to unlock ${option.name}`);
      return;
    }
    if (option.route) {
      navigate(option.route);
      return;
    }
    navigate('/layouts', { state: { mode: option.mode } });
  };

  if (!player) return null;

  return (
    <div className={`page-container ${styles.page}`}>
      <div className={`page-content ${styles.content}`}>
        <header className={styles.header}>
          <span className={styles.backSlot}>
            <IconButton
              icon={<ArrowLeft size={20} />}
              label="Go back"
              variant="ghost"
              onClick={() => navigate('/lobby')}
            />
          </span>
          <div className={styles.headerCopy}>
            <h1 className="page-title">Choose a Mode</h1>
            <p className="page-subtitle">
              {initialMode ? `Picked from your quick actions — enjoy the round, ${player.name}!` : 'Pick how you want to play today'}
            </p>
          </div>
        </header>

        <motion.div
          variants={listVariants}
          initial="hidden"
          animate="show"
          className={styles.grid}
        >
          {MODES.map((option) => (
            <ModeCard
              key={option.mode}
              option={option}
              level={level}
              played={modeStats[option.mode]?.played ?? 0}
              bestResult={player ? bestResultFor(option, player) : null}
              onSelect={handleSelect}
            />
          ))}
        </motion.div>

        <div className={`glass-panel ${styles.tip}`}>
          <span className={styles.tipIcon} aria-hidden="true">
            💡
          </span>
          <p className={styles.tipText}>
            New here? Start with <strong>Quick Play</strong> and read the
            <button
              type="button"
              onClick={() => navigate('/how-to-play')}
              className={styles.tipLink}
            >
              How to Play
            </button>
            guide first.
          </p>
        </div>

        <PrimaryButton variant="ghost" fullWidth onClick={() => navigate('/lobby')}>
          Back to Lobby
        </PrimaryButton>
      </div>
    </div>
  );
};

export default ModeSelectPage;
