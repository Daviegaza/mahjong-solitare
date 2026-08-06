import { useId } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import {
  Ban,
  Clock,
  Coins,
  Crown,
  Flag,
  Gauge,
  Home,
  Hourglass,
  Lightbulb,
  Medal,
  RotateCcw,
  Shuffle,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import type { GameConfig, GameSession } from '@/types';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import { calculateBoosterCashIn } from '@/stores/playerStore';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { formatTime } from '@/utils';
import {
  calculateCoinGain,
  calculateCompletionBonus,
  calculateXpGain,
} from '@/engine/scoring';
import { computeStars, getResultBadges, useCountUp } from './resultUtils';
import styles from './ResultsCard.module.css';

export interface ResultsCardProps {
  session: GameSession;
  config: GameConfig;
  onReplay: () => void;
  onLobby: () => void;
}

const BADGE_ICONS: Record<string, ReactNode> = {
  'no-hint': <Lightbulb size={14} aria-hidden="true" />,
  'no-shuffle': <Shuffle size={14} aria-hidden="true" />,
  perfect: <Crown size={14} aria-hidden="true" />,
  'fast-clear': <Gauge size={14} aria-hidden="true" />,
  'combo-master': <Zap size={14} aria-hidden="true" />,
};

/**
 * Post-game results card, usable as a modal replacement or embedded in a
 * page (e.g. ResultsPage). Shows different content based on the session
 * status:
 * - won: celebratory summary with score, stars, badges and rewards.
 * - lost: defeat summary ("Time's up" / "Out of moves") with progress.
 * - abandoned: muted summary with progress.
 */
export function ResultsCard({ session, config, onReplay, onLobby }: ResultsCardProps) {
  const reducedMotion = useReducedMotion();
  const titleId = useId();

  const won = session.status === 'won';
  const lost = session.status === 'lost';
  const abandoned = session.status === 'abandoned';

  const elapsedMs =
    session.endedAt && session.startedAt ? session.endedAt - session.startedAt : session.elapsedMs;

  const timeUp = config.useTimer && config.timeLimitMs > 0 && elapsedMs >= config.timeLimitMs;

  const title = won
    ? 'Board Cleared!'
    : lost
      ? timeUp
        ? "Time's Up!"
        : 'Out of Moves'
      : 'Game Abandoned';

  const message = won
    ? 'Every pair matched — beautiful work!'
    : lost
      ? timeUp
        ? 'The timer ran out before the board was cleared.'
        : 'There were no more free pairs left on the board.'
      : 'This game was left before it was finished.';

  const stars = won ? computeStars(session) : 0;
  const badges = won ? getResultBadges(session, elapsedMs) : [];
  const xp = won ? calculateXpGain(session, config) : 0;
  const cashIn = calculateBoosterCashIn(
    config.hintsAllowed - session.hintsUsed,
    config.shufflesAllowed - session.shufflesUsed,
    won,
  );
  const coins = won ? calculateCoinGain(session, config) + cashIn.coins : 0;
  const completionBonus = won ? calculateCompletionBonus(session, config) : 0;
  const animatedScore = useCountUp(session.score, !reducedMotion, 1100);

  const pairsPct =
    session.totalPairs > 0 ? Math.min(100, (session.pairsMatched / session.totalPairs) * 100) : 0;

  const statusIcon = won ? (
    <Trophy size={40} aria-hidden="true" />
  ) : lost ? (
    timeUp ? (
      <Hourglass size={40} aria-hidden="true" />
    ) : (
      <Ban size={40} aria-hidden="true" />
    )
  ) : (
    <Flag size={40} aria-hidden="true" />
  );

  const stats: { label: string; value: string }[] = [
    { label: 'Pairs', value: `${session.pairsMatched}/${session.totalPairs}` },
    { label: 'Hints Used', value: String(session.hintsUsed) },
    { label: 'Shuffles Used', value: String(session.shufflesUsed) },
    { label: 'Best Combo', value: `x${session.combo.count}` },
  ];

  return (
    <motion.section
      className={styles.card}
      aria-labelledby={titleId}
      initial={{ opacity: 0, y: 24, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 240, damping: 24 }}
    >
      <div
        className={`${styles.statusIcon} ${
          won ? styles.statusWon : lost ? styles.statusLost : styles.statusAbandoned
        }`}
      >
        {statusIcon}
      </div>

      <h2 id={titleId} className={styles.title}>
        {title}
      </h2>
      <p className={styles.message}>{message}</p>

      <div className={styles.scoreRow}>
        <span className={styles.scoreLabel}>Score</span>
        <span className={styles.scoreValue}>{animatedScore.toLocaleString()}</span>
        <span className={styles.time}>
          <Clock size={13} aria-hidden="true" />
          {formatTime(elapsedMs)}
        </span>
      </div>

      <div className={styles.progress}>
        <div className={styles.progressLabel}>
          <span>Progress</span>
          <span>
            {session.pairsMatched} / {session.totalPairs} pairs
          </span>
        </div>
        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-label="Pairs matched"
          aria-valuemin={0}
          aria-valuemax={session.totalPairs}
          aria-valuenow={session.pairsMatched}
        >
          <motion.div
            className={styles.progressFill}
            initial={{ width: 0 }}
            animate={{ width: `${pairsPct}%` }}
            transition={{ duration: 0.9, delay: 0.2, ease: 'easeOut' }}
          />
        </div>
      </div>

      <div className={styles.stats} role="list" aria-label="Game statistics">
        {stats.map((stat) => (
          <div key={stat.label} className={styles.stat} role="listitem">
            <span className={styles.statValue}>{stat.value}</span>
            <span className={styles.statLabel}>{stat.label}</span>
          </div>
        ))}
      </div>

      {won && (
        <>
          <div
            className={styles.stars}
            role="img"
            aria-label={`${stars} of 3 stars earned`}
          >
            {[0, 1, 2].map((i) => (
              <span key={i} className={`${styles.star} ${i < stars ? styles.starFilled : ''}`}>
                <Star size={26} fill={i < stars ? 'currentColor' : 'none'} aria-hidden="true" />
              </span>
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

          <div className={styles.rewards}>
            <div className={styles.xpRow}>
              <Sparkles size={15} aria-hidden="true" />
              <span className={styles.xpLabel}>XP Gained</span>
              <span className={styles.xpValue}>+{xp}</span>
              <span className={styles.coinValue}>
                <Coins size={15} aria-hidden="true" />
                +{coins}
              </span>
            </div>
            <p className={styles.bonusNote}>
              Including a {completionBonus.toLocaleString()} point clear bonus
            </p>
          </div>
        </>
      )}

      <div className={styles.actions}>
        <PrimaryButton
          variant={won ? 'primary' : 'secondary'}
          fullWidth
          onClick={onReplay}
          leftIcon={<RotateCcw size={18} aria-hidden="true" />}
        >
          {won ? 'Replay' : 'Try Again'}
        </PrimaryButton>
        <PrimaryButton
          variant="ghost"
          fullWidth
          onClick={onLobby}
          leftIcon={<Home size={18} aria-hidden="true" />}
        >
          Lobby
        </PrimaryButton>
      </div>
    </motion.section>
  );
}
