import { useMemo } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  Clock,
  Coins,
  Crown,
  Gauge,
  Home,
  Lightbulb,
  Map,
  Medal,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import type { GameConfig, GameSession } from '@/types';
import { Modal } from '@/components/common/Modal';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatTime } from '@/utils';
import {
  calculateCoinGain,
  calculateCompletionBonus,
  calculateXpGain,
} from '@/engine/scoring';
import { computeStars, getResultBadges, useCountUp } from './resultUtils';
import styles from './WinModal.module.css';

export interface WinModalProps {
  open: boolean;
  session: GameSession;
  config: GameConfig;
  onReplay: () => void;
  /** Shown only in adventure mode. */
  onNextLevel?: () => void;
  onLobby: () => void;
  /** Optional dismiss; no-op when omitted so the modal is action-gated. */
  onClose?: () => void;
}

const CONFETTI_COLORS = [
  '#E8B63C',
  '#F4D078',
  '#2E9E6B',
  '#58C98F',
  '#D94F4F',
  '#3E7BB8',
  '#FFFFFF',
];

interface ConfettiPiece {
  id: number;
  left: number;
  delay: number;
  duration: number;
  size: number;
  color: string;
  sway: number;
  rotation: number;
}

const BADGE_ICONS: Record<string, ReactNode> = {
  'no-hint': <Lightbulb size={14} aria-hidden="true" />,
  'no-shuffle': <Shuffle size={14} aria-hidden="true" />,
  perfect: <Crown size={14} aria-hidden="true" />,
  'fast-clear': <Gauge size={14} aria-hidden="true" />,
  'combo-master': <Zap size={14} aria-hidden="true" />,
};

/**
 * Victory screen: confetti, animated score count-up, completion time,
 * statistics, performance badges, stars, XP/coins rewards and the
 * Replay / Next Level / Lobby actions. The panel enters with a celebratory
 * scale + fade via the shared Modal.
 */
export function WinModal({
  open,
  session,
  config,
  onReplay,
  onNextLevel,
  onLobby,
  onClose,
}: WinModalProps) {
  const reducedMotion = useReducedMotion();

  const elapsedMs =
    session.endedAt && session.startedAt ? session.endedAt - session.startedAt : session.elapsedMs;

  const stars = computeStars(session);
  const badges = getResultBadges(session, elapsedMs);
  const xp = calculateXpGain(session, config);
  const coins = calculateCoinGain(session, config);
  const completionBonus = calculateCompletionBonus(session, config);
  const animatedScore = useCountUp(session.score, open && !reducedMotion, 1400);

  const confetti = useMemo<ConfettiPiece[]>(() => {
    if (reducedMotion) return [];
    return Array.from({ length: 36 }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 1.4,
      duration: 2.6 + Math.random() * 2.2,
      size: 6 + Math.random() * 6,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      sway: 24 + Math.random() * 44,
      rotation: 120 + Math.random() * 480,
    }));
  }, [reducedMotion]);

  const stats: { label: string; value: string }[] = [
    { label: 'Pairs', value: `${session.pairsMatched}/${session.totalPairs}` },
    { label: 'Hints Used', value: String(session.hintsUsed) },
    { label: 'Shuffles Used', value: String(session.shufflesUsed) },
    { label: 'Best Combo', value: `x${session.combo.count}` },
  ];

  return (
    <Modal open={open} onClose={onClose ?? (() => undefined)} title="Board Cleared!">
      <div className={styles.container}>
        {confetti.length > 0 && (
          <div className={styles.confettiLayer} aria-hidden="true">
            {confetti.map((c) => (
              <span
                key={c.id}
                className={styles.confetti}
                style={
                  {
                    left: `${c.left}%`,
                    '--delay': `${c.delay}s`,
                    '--duration': `${c.duration}s`,
                    '--size': `${c.size}px`,
                    '--color': c.color,
                    '--sway': `${c.sway}px`,
                    '--rotation': `${c.rotation}deg`,
                  } as CSSProperties
                }
              />
            ))}
          </div>
        )}

        <div className={styles.content}>
          <div className={styles.trophy} aria-hidden="true">
            <Trophy size={56} />
          </div>

          <div className={styles.scoreSection}>
            <p className={styles.scoreLabel}>Final Score</p>
            <p className={styles.scoreValue}>{animatedScore.toLocaleString()}</p>
            <p className={styles.time}>
              <Clock size={14} aria-hidden="true" />
              {formatTime(elapsedMs)}
            </p>
          </div>

          <div className={styles.stats} role="list" aria-label="Game statistics">
            {stats.map((stat) => (
              <div key={stat.label} className={styles.stat} role="listitem">
                <span className={styles.statValue}>{stat.value}</span>
                <span className={styles.statLabel}>{stat.label}</span>
              </div>
            ))}
          </div>

          {badges.length > 0 && (
            <div className={styles.badges} aria-label="Performance badges">
              {badges.map((badge) => (
                <span key={badge.id} className={styles.badge}>
                  <span className={styles.badgeIcon} aria-hidden="true">
                    {BADGE_ICONS[badge.id] ?? <Medal size={14} />}
                  </span>
                  {badge.label}
                </span>
              ))}
            </div>
          )}

          <div className={styles.stars} role="img" aria-label={`${stars} of 3 stars earned`}>
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className={`${styles.star} ${i < stars ? styles.starFilled : ''}`}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  delay: 0.5 + i * 0.2,
                  type: 'spring',
                  stiffness: 400,
                  damping: 18,
                }}
              >
                <Star size={30} fill={i < stars ? 'currentColor' : 'none'} aria-hidden="true" />
              </motion.span>
            ))}
          </div>

          <div className={styles.rewards}>
            <div className={styles.xpRow}>
              <Sparkles size={16} aria-hidden="true" />
              <span className={styles.xpLabel}>XP Gained</span>
              <span className={styles.xpValue}>+{xp}</span>
            </div>
            <div
              className={styles.xpTrack}
              role="progressbar"
              aria-label="XP gained"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={100}
            >
              <motion.div
                className={styles.xpFill}
                initial={{ width: 0 }}
                animate={{ width: '100%' }}
                transition={{ duration: 1.1, delay: 0.6, ease: 'easeOut' }}
              />
            </div>
            <div className={styles.coinRow}>
              <Coins size={16} aria-hidden="true" />
              <span>+{coins} coins</span>
            </div>
            <p className={styles.bonusNote}>
              Including a {completionBonus.toLocaleString()} point clear bonus
            </p>
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <PrimaryButton
          variant="primary"
          fullWidth
          size="lg"
          onClick={onReplay}
          leftIcon={<RotateCcw size={18} aria-hidden="true" />}
        >
          Replay
        </PrimaryButton>
        {config.mode === 'adventure' && onNextLevel != null && (
          <PrimaryButton
            variant="gold"
            fullWidth
            size="lg"
            onClick={onNextLevel}
            leftIcon={<Map size={18} aria-hidden="true" />}
          >
            Next Level
          </PrimaryButton>
        )}
        <PrimaryButton
          variant="secondary"
          fullWidth
          size="lg"
          onClick={onLobby}
          leftIcon={<Home size={18} aria-hidden="true" />}
        >
          Lobby
        </PrimaryButton>
      </div>
    </Modal>
  );
}
