import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  Coins,
  Crown,
  Flag,
  Gauge,
  Home,
  Hourglass,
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
import { useGameStore } from '@/stores/useGameStore';
import { calculateBoosterCashIn, usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { useAdventureStore } from '@/stores/useAdventureStore';
import { applyReward } from '@/stores/applyReward';
import { useDailyChallenge } from '@/hooks/useDailyChallenge';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { computeStars, getResultBadges, useCountUp } from '@/components/modals/resultUtils';
import {
  calculateCoinGain,
  calculateCompletionBonus,
  calculateXpGain,
} from '@/engine/scoring';
import { loadData, removeData, saveData } from '@/engine/persistence';
import { LEVELS } from '@/constants';
import { getLayoutMeta } from '@/data/layouts';
import { formatTime } from '@/utils';
import { PrimaryButton } from '@/components/common/PrimaryButton';
import styles from './ResultsPage.module.css';

// ─── Constants ──────────────────────────────────────────────────────────────

/** Sidecar used to carry adventure context across /game → /results. */
const ACTIVE_ADVENTURE_KEY = 'mahjong-solitaire:active-adventure';
/** Idempotency marker so a session is only recorded once. */
const LAST_RECORDED_KEY = 'mahjong-solitaire:last-recorded-session';

/** Icon per badge id from `getResultBadges`. */
const BADGE_ICONS: Record<string, React.ReactNode> = {
  'no-hint': <Lightbulb size={14} aria-hidden="true" />,
  'no-shuffle': <Shuffle size={14} aria-hidden="true" />,
  perfect: <Crown size={14} aria-hidden="true" />,
  'fast-clear': <Gauge size={14} aria-hidden="true" />,
  'combo-master': <Zap size={14} aria-hidden="true" />,
};

/** Confetti bursts rendered behind the celebration. */
const CONFETTI = [
  { left: 8, delay: 0.1, duration: 2.4, emoji: '🎉' },
  { left: 18, delay: 0.35, duration: 2.8, emoji: '✨' },
  { left: 30, delay: 0.2, duration: 2.2, emoji: '🀄' },
  { left: 44, delay: 0.5, duration: 2.6, emoji: '🎊' },
  { left: 58, delay: 0.15, duration: 2.9, emoji: '✨' },
  { left: 70, delay: 0.4, duration: 2.3, emoji: '🎉' },
  { left: 82, delay: 0.25, duration: 2.7, emoji: '🀄' },
  { left: 92, delay: 0.55, duration: 2.4, emoji: '🎊' },
];

interface ResultsNavState {
  session?: GameSession | null;
  config?: GameConfig | null;
  adventureRegionId?: string | null;
  adventureLevelId?: string | null;
}

interface ActiveAdventure {
  regionId: string;
  levelId: string;
}

function readActiveAdventure(state: ResultsNavState | null): ActiveAdventure | null {
  if (state?.adventureRegionId && state?.adventureLevelId) {
    return { regionId: state.adventureRegionId, levelId: state.adventureLevelId };
  }
  return loadData<ActiveAdventure | null>(ACTIVE_ADVENTURE_KEY, null);
}

/**
 * Post-game results screen. Reads the finished session from the game store
 * (or navigation state) and shows a win/loss summary: animated score, stars,
 * performance badges, stats, XP bar, coin rewards, and in adventure mode a
 * Next Level action. Game bookkeeping (statistics, missions, achievements,
 * player counters) is recorded exactly once per session.
 */
export const ResultsPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const reducedMotion = useReducedMotion();

  const navState = (location.state ?? null) as ResultsNavState | null;
  const storeSession = useGameStore((state) => state.session);
  const storeConfig = useGameStore((state) => state.config);
  const player = usePlayerStore((state) => state.player);
  const adventureRegions = useAdventureStore((state) => state.regions);

  const session = navState?.session ?? storeSession;
  const config = navState?.config ?? storeConfig ?? null;

  // Adventure context captured once (the sidecar is consumed below).
  const [activeAdventure] = useState<ActiveAdventure | null>(() =>
    readActiveAdventure(navState),
  );
  const [outcome, setOutcome] = useState<{
    levelUp: boolean;
    level: number;
    xpIntoLevel: number;
    xpForNextLevel: number;
  } | null>(null);
  const [highlights, setHighlights] = useState<{
    missions: string[];
    achievements: string[];
  }>({ missions: [], achievements: [] });
  const handledRef = useRef<string | null>(null);

  const { todayChallenge, completeChallenge } = useDailyChallenge();

  const won = session?.status === 'won';
  const abandoned = session?.status === 'abandoned';
  const elapsedMs =
    session && session.endedAt && session.startedAt
      ? session.endedAt - session.startedAt
      : session?.elapsedMs ?? 0;

  const timeUp =
    !!config && config.useTimer && config.timeLimitMs > 0 && elapsedMs >= config.timeLimitMs;

  const animatedScore = useCountUp(session?.score ?? 0, !reducedMotion, won ? 1500 : 900);

  const stars = session && won ? computeStars(session) : 0;
  const badges = session && won ? getResultBadges(session, elapsedMs) : [];
  const xpGained = session && config ? calculateXpGain(session, config) : 0;
  const coinsGained =
    session && config
      ? calculateCoinGain(session, config) +
        calculateBoosterCashIn(
          config.hintsAllowed - session.hintsUsed,
          config.shufflesAllowed - session.shufflesUsed,
          won,
        ).coins
      : 0;
  const completionBonus =
    session && config ? calculateCompletionBonus(session, config) : 0;

  // Next adventure level (after this one is completed in the effect below).
  const nextLevel = useMemo(() => {
    if (!session || session.mode !== 'adventure' || !won || !activeAdventure) return null;
    const region = adventureRegions.find((r) => r.id === activeAdventure.regionId);
    return region?.levels.find((level) => level.unlocked && !level.completed) ?? null;
  }, [session, won, activeAdventure, adventureRegions]);

  // ─── One-time bookkeeping per session ─────────────────────
  useEffect(() => {
    if (!session) return;
    if (handledRef.current === session.id) return;
    if (loadData<string | null>(LAST_RECORDED_KEY, null) === session.id) return;
    handledRef.current = session.id;
    saveData(LAST_RECORDED_KEY, session.id);

    const cleared = session.status === 'won';

    // Adventure: record the level completion first so region totals below
    // include this game.
    let adventureRegionsCompleted: number | undefined;
    let bossLevelsCleared: number | undefined;
    if (cleared && session.mode === 'adventure' && activeAdventure) {
      useAdventureStore.getState().completeLevel(activeAdventure.regionId, activeAdventure.levelId, {
        stars: computeStars(session),
        score: session.score,
        timeMs: elapsedMs,
      });
      removeData(ACTIVE_ADVENTURE_KEY);
      const regions = useAdventureStore.getState().regions;
      adventureRegionsCompleted = regions.filter((r) => r.completed).length;
      bossLevelsCleared = regions
        .flatMap((r) => r.levels)
        .filter((level) => level.isBoss && level.completed).length;
    }

    // Statistics, history, missions, achievements and player counters.
    const progress = useProgressStore.getState().recordGameResult({
      sessionId: session.id,
      mode: session.mode,
      layoutId: session.layoutId,
      layoutName: getLayoutMeta(session.layoutId).name,
      score: session.score,
      timeMs: elapsedMs,
      cleared,
      pairsMatched: session.pairsMatched,
      highestCombo: session.combo.count,
      hintsUsed: session.hintsUsed,
      shufflesUsed: session.shufflesUsed,
      undosUsed: session.undosUsed,
      adventureRegionsCompleted,
      bossLevelsCleared,
    });
    setHighlights({
      missions: progress.completedMissions.map((mission) => mission.title),
      achievements: progress.unlockedAchievements.map((achievement) => achievement.title),
    });

    // NOTE: the per-game coin/XP grant is owned by
    // `playerStore.updateAfterGame` (called once from `gameStore.endGame`).
    // This page only *displays* those amounts — granting them again here would
    // pay the player two to three times for one board.

    // Daily challenge completion + one-time reward grant.
    if (cleared && session.mode === 'daily-challenge' && todayChallenge) {
      completeChallenge(session.score, elapsedMs);
      applyReward(todayChallenge.reward);
    }

    // Level-up banner data. The game's XP already landed before this page
    // mounted, so the "before" level is reconstructed from the XP total minus
    // this game's gain rather than from a stale profile snapshot.
    const updated = usePlayerStore.getState().player;
    if (updated) {
      const level = Math.min(updated.level, LEVELS.MAX_LEVEL);
      const threshold = LEVELS.XP_THRESHOLDS[level - 1] ?? 0;
      const nextThreshold = LEVELS.XP_THRESHOLDS[level] ?? threshold;
      const xpBefore = Math.max(0, updated.xp - (config ? calculateXpGain(session, config) : 0));
      let levelBefore = 1;
      while (
        levelBefore < LEVELS.MAX_LEVEL &&
        xpBefore >= (LEVELS.XP_THRESHOLDS[levelBefore] ?? Number.POSITIVE_INFINITY)
      ) {
        levelBefore += 1;
      }
      setOutcome({
        levelUp: level > levelBefore,
        level,
        xpIntoLevel: Math.max(0, updated.xp - threshold),
        xpForNextLevel: Math.max(1, nextThreshold - threshold),
      });
    }
  }, [session, config, activeAdventure, todayChallenge, completeChallenge, elapsedMs]);

  // ─── Handlers ─────────────────────────────────────────────
  const handleReplay = () => {
    if (!session) return;
    navigate(`/game?mode=${session.mode}&layout=${session.layoutId}&seed=${session.seed}`);
  };

  const handleNextLevel = () => {
    if (!nextLevel) return;
    saveData(ACTIVE_ADVENTURE_KEY, {
      regionId: nextLevel.regionId,
      levelId: nextLevel.id,
    });
    navigate(`/game?mode=adventure&layout=${nextLevel.layoutId}`);
  };

  const handleLobby = () => navigate('/lobby');

  // ─── Fallback: no session to show ─────────────────────────
  if (!session) {
    return (
      <div className={`page-container ${styles.page}`}>
        <div className={styles.empty}>
          <span className={styles.emptyIcon} aria-hidden="true">🀄</span>
          <h2 className={styles.emptyTitle}>No game to show</h2>
          <p className={styles.emptyText}>Finish a game to see your results here.</p>
          <PrimaryButton variant="primary" onClick={handleLobby} leftIcon={<Home size={18} />}>
            Return to Lobby
          </PrimaryButton>
        </div>
      </div>
    );
  }

  const layoutName = getLayoutMeta(session.layoutId).name;

  const stats: { label: string; value: string }[] = [
    { label: 'Pairs Matched', value: `${session.pairsMatched}/${session.totalPairs}` },
    { label: 'Highest Combo', value: `x${session.combo.count}` },
    { label: 'Hints Used', value: String(session.hintsUsed) },
    { label: 'Shuffles Used', value: String(session.shufflesUsed) },
  ];

  return (
    <div className={`page-container ${styles.page}`}>
      <div className={styles.content}>
        {won && (
          <div className={styles.confettiLayer} aria-hidden="true">
            {CONFETTI.map((piece, index) => (
              <motion.span
                key={index}
                className={styles.confettiPiece}
                style={{ left: `${piece.left}%` }}
                initial={{ opacity: 0, y: 40 }}
                animate={{ opacity: [0, 1, 1, 0], y: -220, rotate: [0, 20, -12] }}
                transition={{
                  duration: piece.duration,
                  delay: piece.delay,
                  ease: 'easeOut',
                }}
              >
                {piece.emoji}
              </motion.span>
            ))}
          </div>
        )}

        {/* ── Status header ─────────────────────────────────── */}
        <motion.div
          className={`${styles.statusIcon} ${won ? styles.statusWon : styles.statusLost}`}
          initial={{ scale: 0.4, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        >
          {won ? (
            <Trophy size={44} aria-hidden="true" />
          ) : timeUp ? (
            <Hourglass size={44} aria-hidden="true" />
          ) : (
            <Flag size={44} aria-hidden="true" />
          )}
        </motion.div>

        <h1 className={won ? styles.titleWin : styles.titleLose}>
          {won ? 'Board Cleared!' : abandoned || !timeUp ? 'Game Over' : "Time's Up!"}
        </h1>
        <p className={styles.message}>
          {won
            ? `Every pair matched on ${layoutName} — beautiful work!`
            : abandoned
              ? 'This game was left before it was finished. The tiles will be waiting for you.'
              : timeUp
                ? 'The timer ran out before the board was cleared. So close — try again!'
                : 'No more free pairs were left. A shuffle might have saved it — try again!'}
        </p>

        {/* ── Score ─────────────────────────────────────────── */}
        <div className={styles.scoreRow}>
          <span className={styles.scoreLabel}>Score</span>
          <motion.span
            className={styles.scoreValue}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            {animatedScore.toLocaleString()}
          </motion.span>
          <span className={styles.time}>
            <Clock size={13} aria-hidden="true" />
            {formatTime(elapsedMs)}
          </span>
        </div>

        {won && (
          <>
            {/* ── Stars ──────────────────────────────────────── */}
            <div className={styles.stars} role="img" aria-label={`${stars} of 3 stars earned`}>
              {[0, 1, 2].map((index) => (
                <motion.span
                  key={index}
                  className={`${styles.star} ${index < stars ? styles.starFilled : ''}`}
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{
                    type: 'spring',
                    stiffness: 320,
                    damping: 14,
                    delay: 0.55 + index * 0.22,
                  }}
                >
                  <Star
                    size={34}
                    fill={index < stars ? 'currentColor' : 'none'}
                    aria-hidden="true"
                  />
                </motion.span>
              ))}
            </div>

            {/* ── Badges ─────────────────────────────────────── */}
            {badges.length > 0 && (
              <motion.div
                className={styles.badges}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 }}
                aria-label="Performance badges"
              >
                {badges.map((badge) => (
                  <span key={badge.id} className={styles.badge}>
                    <span className={styles.badgeIcon} aria-hidden="true">
                      {BADGE_ICONS[badge.id] ?? <Medal size={14} />}
                    </span>
                    {badge.label}
                  </span>
                ))}
              </motion.div>
            )}
          </>
        )}

        {/* ── Stats grid ────────────────────────────────────── */}
        <div className={styles.statGrid} role="list" aria-label="Game statistics">
          {stats.map((stat, index) => (
            <motion.div
              key={stat.label}
              className={styles.statCard}
              role="listitem"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + index * 0.08 }}
            >
              <span className={styles.statValue}>{stat.value}</span>
              <span className={styles.statLabel}>{stat.label}</span>
            </motion.div>
          ))}
        </div>

        {won && (
          <>
            {/* ── Rewards ────────────────────────────────────── */}
            <motion.div
              className={styles.rewardsCard}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 1.35 }}
            >
              <div className={styles.rewardRow}>
                <span className={styles.rewardItem}>
                  <Sparkles size={15} aria-hidden="true" />
                  +{xpGained} XP
                </span>
                <span className={styles.rewardItem}>
                  <Coins size={15} aria-hidden="true" />
                  +{coinsGained} coins
                </span>
              </div>
              <p className={styles.bonusNote}>
                Including a {completionBonus.toLocaleString()} point clear bonus
              </p>

              {/* XP bar — mounts after bookkeeping so it animates with final values */}
              {outcome && player && (
                <div className={styles.xpBlock}>
                  <div className={styles.xpHeader}>
                    <span className={styles.xpLevel}>Lv {outcome.level}</span>
                    <span className={styles.xpText}>
                      {outcome.xpIntoLevel.toLocaleString()} /{' '}
                      {outcome.xpForNextLevel.toLocaleString()} XP
                    </span>
                  </div>
                  <div
                    className={styles.xpTrack}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(
                      (outcome.xpIntoLevel / outcome.xpForNextLevel) * 100,
                    )}
                    aria-label="Level progress"
                  >
                    <motion.div
                      className={styles.xpFill}
                      initial={{ width: 0 }}
                      animate={{
                        width: `${Math.min(
                          100,
                          (outcome.xpIntoLevel / outcome.xpForNextLevel) * 100,
                        )}%`,
                      }}
                      transition={{ duration: 0.9, delay: 1.6, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              )}

              <AnimatePresence>
                {outcome?.levelUp && (
                  <motion.div
                    className={styles.levelUp}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    ⭐ Level Up! You are now level {outcome.level}
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* ── Achievement / mission highlights ───────────── */}
            <AnimatePresence>
              {(highlights.achievements.length > 0 || highlights.missions.length > 0) && (
                <motion.div
                  className={styles.highlights}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {highlights.achievements.map((title) => (
                    <div key={title} className={styles.achievementBanner}>
                      🏅 Achievement unlocked: {title}
                    </div>
                  ))}
                  {highlights.missions.map((title) => (
                    <div key={title} className={styles.missionBanner}>
                      🎯 Mission complete: {title}
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {/* ── Actions ───────────────────────────────────────── */}
        <div className={styles.actions}>
          {won && session.mode === 'adventure' && nextLevel && (
            <PrimaryButton
              variant="gold"
              fullWidth
              onClick={handleNextLevel}
              leftIcon={<Map size={18} aria-hidden="true" />}
            >
              Next Level
            </PrimaryButton>
          )}
          <PrimaryButton
            variant={won ? 'primary' : 'secondary'}
            fullWidth
            onClick={handleReplay}
            leftIcon={<RotateCcw size={18} aria-hidden="true" />}
          >
            {won ? 'Replay' : 'Try Again'}
          </PrimaryButton>
          <PrimaryButton
            variant="ghost"
            fullWidth
            onClick={handleLobby}
            leftIcon={<Home size={18} aria-hidden="true" />}
          >
            Return to Lobby
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
