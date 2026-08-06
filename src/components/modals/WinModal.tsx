import { useEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Clock,
  Coins,
  Crown,
  Flame,
  Gauge,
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
import { useSound } from '@/hooks/useSound';
import { calculateBoosterCashIn, usePlayerStore } from '@/stores/playerStore';
import { getNextStreakRewardLabel } from '@/utils/gameConfig';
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
  /** The prominent "Continue" action. */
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

/** Beat lengths (ms) of the staged celebration. */
const STAMP_MS = 620;
const COIN_POP_MS = 150;
const CASH_TAIL_MS = 260;

/**
 * Celebration stages. Each one is a distinct beat so the win lands as a
 * sequence rather than all at once (Royal Match / Candy Crush pattern):
 * 0 stamp → 1 unused boosters cash into coins → 2 confetti + score count-up
 * → 3 rewards settle and the actions unlock.
 */
type Stage = 0 | 1 | 2 | 3;

/**
 * Victory screen. Staged celebration: a "BOARD CLEARED!" stamp, a cascading
 * cash-in of the boosters the player never needed, confetti, a score
 * count-up and the XP/coin payout flying into their counters — then one
 * prominent Continue action. Every reward number shown here is the number
 * `playerStore.updateAfterGame` already granted; this screen never grants
 * anything itself.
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
  const sound = useSound();
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const winStreak = usePlayerStore((state) => state.player?.winStreak ?? 0);

  const elapsedMs =
    session.endedAt && session.startedAt ? session.endedAt - session.startedAt : session.elapsedMs;

  const stars = computeStars(session);
  const badges = getResultBadges(session, elapsedMs);
  const xp = calculateXpGain(session, config);
  const cashIn = calculateBoosterCashIn(
    config.hintsAllowed - session.hintsUsed,
    config.shufflesAllowed - session.shufflesUsed,
    true,
  );
  const cashedCount = cashIn.hints + cashIn.shuffles;
  const coins = calculateCoinGain(session, config) + cashIn.coins;
  const completionBonus = calculateCompletionBonus(session, config);

  const [stage, setStage] = useState<Stage>(reducedMotion ? 3 : 0);

  // ─── Stage timeline ───────────────────────────────────────
  const cashMs = cashedCount > 0 ? 220 + cashedCount * COIN_POP_MS : 120;

  useEffect(() => {
    if (!open) {
      setStage(0);
      return undefined;
    }
    if (reducedMotion) {
      // No staging: everything is present immediately, no motion, no stamp hit.
      setStage(3);
      return undefined;
    }

    setStage(0);
    soundRef.current.playStamp();
    const timers = [
      window.setTimeout(() => setStage(1), STAMP_MS),
      window.setTimeout(() => setStage(2), STAMP_MS + cashMs),
      window.setTimeout(() => setStage(3), STAMP_MS + cashMs + CASH_TAIL_MS),
    ];
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [open, reducedMotion, cashMs]);

  // Cascading coin pops, one per cashed-in booster.
  useEffect(() => {
    if (stage !== 1 || reducedMotion || cashedCount === 0) return undefined;
    const timers = Array.from({ length: cashedCount }, (_, index) =>
      window.setTimeout(() => soundRef.current.playCoinPop(index), index * COIN_POP_MS),
    );
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [stage, reducedMotion, cashedCount]);

  const animatedScore = useCountUp(session.score, open && !reducedMotion && stage >= 2, 1400);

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

  /** One chip per unused booster, popped in sequence. */
  const cashChips = [
    ...Array.from({ length: cashIn.hints }, (_, i) => ({
      key: `hint-${i}`,
      icon: <Lightbulb size={14} aria-hidden="true" />,
      label: 'Hint',
    })),
    ...Array.from({ length: cashIn.shuffles }, (_, i) => ({
      key: `shuffle-${i}`,
      icon: <Shuffle size={14} aria-hidden="true" />,
      label: 'Shuffle',
    })),
  ];

  const nextStreakReward = getNextStreakRewardLabel(winStreak);

  return (
    <Modal open={open} onClose={onClose ?? (() => undefined)} title="Board Cleared!">
      <div className={styles.container}>
        {stage >= 2 && confetti.length > 0 && (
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

        {/* Stage 0: the stamp lands with a thud. */}
        <AnimatePresence>
          {!reducedMotion && stage === 0 && (
            <motion.div
              className={styles.stampLayer}
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              aria-hidden="true"
            >
              <motion.span
                className={styles.stamp}
                initial={{ scale: 3.2, opacity: 0, rotate: -22 }}
                animate={{ scale: 1, opacity: 1, rotate: -8 }}
                transition={{ type: 'spring', stiffness: 520, damping: 17 }}
              >
                Board Cleared!
              </motion.span>
            </motion.div>
          )}
        </AnimatePresence>

        <div className={styles.content}>
          <div className={styles.trophy} aria-hidden="true">
            <Trophy size={56} />
          </div>

          {reducedMotion && <p className={styles.stampStatic}>Board Cleared!</p>}

          <div className={styles.scoreSection}>
            <p className={styles.scoreLabel}>Final Score</p>
            <p className={styles.scoreValue}>{animatedScore.toLocaleString()}</p>
            <p className={styles.time}>
              <Clock size={14} aria-hidden="true" />
              {formatTime(elapsedMs)}
            </p>
          </div>

          {/* Stage 1: unused boosters cash into coins. */}
          {cashedCount > 0 && stage >= 1 && (
            <div className={styles.cashIn}>
              <p className={styles.cashInTitle}>
                <Sparkles size={14} aria-hidden="true" />
                Unused boosters cashed in
              </p>
              <div className={styles.cashInChips}>
                {cashChips.map((chip, index) => (
                  <span
                    key={chip.key}
                    className={`${styles.cashChip} ${reducedMotion ? styles.cashChipStatic : ''}`}
                    style={{ '--pop-delay': `${index * COIN_POP_MS}ms` } as CSSProperties}
                  >
                    {chip.icon}
                    {chip.label}
                    <b>+25</b>
                  </span>
                ))}
              </div>
              <p className={styles.cashInTotal}>
                <Coins size={14} aria-hidden="true" />+{cashIn.coins} bonus coins
              </p>
            </div>
          )}

          {winStreak > 0 && (
            <div className={styles.streakRow}>
              <span className={styles.streakFlame} aria-hidden="true">
                <Flame size={15} fill="currentColor" />
              </span>
              <span>
                <strong>Win streak: {winStreak} 🔥</strong>
                {nextStreakReward && <em> — next win unlocks {nextStreakReward}</em>}
              </span>
            </div>
          )}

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

          {/* Stage 3: the payout flies into its counters. */}
          <div className={styles.rewards}>
            {stage >= 3 && !reducedMotion && (
              <div className={styles.flyLayer} aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={styles.flyCoin}
                    style={
                      {
                        '--fly-delay': `${i * 70}ms`,
                        '--fly-x': `${(i - 2) * 26}px`,
                      } as CSSProperties
                    }
                  />
                ))}
              </div>
            )}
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
                animate={{ width: stage >= 3 ? '100%' : 0 }}
                transition={{ duration: 1.1, ease: 'easeOut' }}
              />
            </div>
            <div className={styles.coinRow}>
              <Coins size={16} aria-hidden="true" />
              <span>+{coins} coins</span>
            </div>
            <p className={styles.bonusNote}>
              Including a {completionBonus.toLocaleString()} point clear bonus
              {cashIn.coins > 0 ? ` and ${cashIn.coins} booster coins` : ''}
            </p>
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <div className={`${styles.continueWrap} ${reducedMotion ? styles.continueStatic : ''}`}>
          <PrimaryButton
            variant="gold"
            fullWidth
            size="lg"
            onClick={onLobby}
            rightIcon={<ArrowRight size={18} aria-hidden="true" />}
          >
            Continue
          </PrimaryButton>
        </div>
        {config.mode === 'adventure' && onNextLevel != null && (
          <PrimaryButton
            variant="primary"
            fullWidth
            size="lg"
            onClick={onNextLevel}
            leftIcon={<Map size={18} aria-hidden="true" />}
          >
            Next Level
          </PrimaryButton>
        )}
        <PrimaryButton
          variant="ghost"
          fullWidth
          size="lg"
          onClick={onReplay}
          leftIcon={<RotateCcw size={18} aria-hidden="true" />}
        >
          Replay
        </PrimaryButton>
      </div>
    </Modal>
  );
}
