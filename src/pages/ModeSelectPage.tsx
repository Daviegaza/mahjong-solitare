import React, { useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { IconButton, PrimaryButton, useToast } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { formatTime } from '@/utils';
import type { GameMode, LayoutDifficulty, PlayerProfile } from '@/types';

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

const DIFFICULTY_COLOR: Record<LayoutDifficulty, string> = {
  beginner: 'var(--color-green)',
  easy: 'var(--color-jade-light)',
  medium: 'var(--color-gold)',
  hard: 'var(--color-warning)',
  expert: 'var(--color-red-light)',
  master: '#e0568a',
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
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 10,
        padding: '16px 14px',
        borderRadius: 18,
        minHeight: 176,
        background: locked
          ? 'rgba(255, 255, 255, 0.03)'
          : 'rgba(255, 255, 255, 0.055)',
        border: `1px solid ${locked ? 'rgba(255, 255, 255, 0.05)' : 'rgba(255, 255, 255, 0.09)'}`,
        boxShadow: '0 8px 22px rgba(0, 0, 0, 0.2)',
        textAlign: 'left',
        opacity: locked ? 0.55 : 1,
        transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, width: '100%' }}>
        <div
          style={{
            width: 46,
            height: 46,
            borderRadius: 'var(--radius-lg)',
            background: locked ? 'rgba(255, 255, 255, 0.04)' : 'rgba(255, 255, 255, 0.08)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            flexShrink: 0,
            filter: locked ? 'grayscale(1)' : 'none',
          }}
          aria-hidden="true"
        >
          {option.icon}
        </div>
        <span
          style={{
            fontSize: 'var(--font-size-sm)',
            fontWeight: 700,
            color: locked ? 'rgba(245, 240, 232, 0.4)' : 'var(--color-gold-light)',
            marginLeft: 'auto',
            flexShrink: 0,
          }}
          aria-hidden="true"
        >
          {locked ? '🔒' : '›'}
        </span>
      </div>
      <span style={{ fontSize: 'var(--font-size-md)', fontWeight: 700, color: '#f5f0e8', lineHeight: 1.3 }}>
        {option.name}
      </span>
      <span
        style={{
          fontSize: 'var(--font-size-xs)',
          fontWeight: 700,
          color: DIFFICULTY_COLOR[option.difficulty],
          padding: '2px 8px',
          borderRadius: 'var(--radius-full)',
          background: 'rgba(255, 255, 255, 0.06)',
        }}
      >
        {DIFFICULTY_LABEL[option.difficulty]}
      </span>
      <p
        style={{
          margin: '2px 0 0',
          fontSize: 'var(--font-size-xs)',
          color: 'rgba(245, 240, 232, 0.55)',
          lineHeight: 1.45,
          flex: 1,
        }}
      >
        {option.description}
      </p>
      <p
        style={{
          margin: '6px 0 0',
          fontSize: 10,
          color: bestResult ? 'var(--color-gold-light)' : 'rgba(245, 240, 232, 0.4)',
          fontWeight: bestResult ? 700 : 400,
        }}
      >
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
    <div
      className="page-container"
      style={{ background: 'linear-gradient(180deg, #1a2a3e 0%, #141428 100%)' }}
    >
      <div
        className="page-content"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          color: 'var(--color-text-inverse)',
        }}
      >
        <header style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <IconButton
            icon={<ArrowLeft size={20} />}
            label="Go back"
            variant="ghost"
            onClick={() => navigate('/lobby')}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: '#f5f0e8' }}>
              Choose a Mode
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.55)' }}>
              {initialMode ? `Picked from your quick actions — enjoy the round, ${player.name}!` : 'Pick how you want to play today'}
            </p>
          </div>
        </header>

        <motion.div
          variants={listVariants}
          initial="hidden"
          animate="show"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}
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

        <div
          style={{
            marginTop: 4,
            padding: '14px 16px',
            borderRadius: 16,
            background: 'rgba(201, 168, 76, 0.1)',
            border: '1px solid rgba(201, 168, 76, 0.3)',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <span style={{ fontSize: 24 }} aria-hidden="true">
            💡
          </span>
          <p style={{ margin: 0, flex: 1, fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.75)' }}>
            New here? Start with <strong>Quick Play</strong> and read the
            <button
              type="button"
              onClick={() => navigate('/how-to-play')}
              style={{ color: 'var(--color-gold-light)', fontWeight: 700, padding: '0 4px' }}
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
