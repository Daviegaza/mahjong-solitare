import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarDays, Clock, Flame, Medal, Play, Trophy } from 'lucide-react';
import { CurrencyBadge, IconButton, PrimaryButton, useToast } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';
import { useDailyChallenge } from '@/hooks/useDailyChallenge';
import { getLayoutMeta } from '@/data/layouts';
import { getDailyChallengeLeaderboard } from '@/data/mock/leaderboards';
import { defaultAvatars } from '@/data/mock/player';
import { formatTime } from '@/utils';
import type { ChallengeObjective, LeaderboardEntry } from '@/types';
import styles from './DailyChallengePage.module.css';

/** Emoji lookup for the mock leaderboard avatar ids. */
const AVATAR_EMOJI: Record<string, string> = Object.fromEntries(
  defaultAvatars.map((avatar) => [avatar.id, avatar.emoji]),
);

function avatarEmoji(avatarId: string): string {
  return AVATAR_EMOJI[avatarId] ?? '🐼';
}

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

/** Short "Aug 2" label for a YYYY-MM-DD calendar key. */
function shortDateKey(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** Full-month completion grid (uses the hook's `calendarMonth`). */
function MonthlyCalendarSection({
  calendarMonth,
}: {
  calendarMonth: (year: number, month: number) => {
    date: string;
    day: number;
    completed: boolean;
    bestScore: number;
    isToday: boolean;
  }[];
}) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const days = calendarMonth(year, month);
  const monthLabel = now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const completedCount = days.filter((day) => day.completed).length;

  // Leading blanks so day 1 lands on the correct weekday column.
  const firstWeekday = new Date(year, month, 1).getDay();
  const blanks = Array.from({ length: firstWeekday }, (_, i) => i);

  return (
    <motion.section variants={itemVariants} aria-label="Monthly calendar">
      <div className={styles.sectionHead}>
        <CalendarDays size={15} className={styles.sectionIcon} aria-hidden="true" />
        <p className="section-title">{monthLabel}</p>
        <span className={styles.sectionAside}>
          {completedCount}/{days.length} completed
        </span>
      </div>
      <div className={`glass-panel ${styles.monthGrid}`}>
        {WEEKDAY_LABELS.map((label, index) => (
          <span key={`${label}-${index}`} className={styles.weekday}>
            {label}
          </span>
        ))}
        {blanks.map((blank) => (
          <span key={`blank-${blank}`} aria-hidden="true" />
        ))}
        {days.map((day) => (
          <div
            key={day.date}
            title={day.completed ? `Completed — best ${day.bestScore.toLocaleString()}` : day.date}
            className={[
              styles.monthDay,
              day.completed ? styles.monthDayDone : '',
              day.isToday ? styles.monthDayToday : '',
            ]
              .filter(Boolean)
              .join(' ')}
            role="img"
            aria-label={`${day.date}${day.completed ? ', completed' : ''}${day.isToday ? ', today' : ''}`}
          >
            {day.day}
          </div>
        ))}
      </div>
    </motion.section>
  );
}

/** One ranked row of the mock daily leaderboard. */
function DailyLeaderboardRow({ entry, index }: { entry: LeaderboardEntry; index: number }) {
  const topThree = index < 3;
  return (
    <div
      className={[
        styles.row,
        entry.isCurrentPlayer ? styles.rowMe : index % 2 === 0 ? styles.rowAlt : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={styles.rank} aria-hidden="true">
        {topThree ? ['🥇', '🥈', '🥉'][index] : entry.rank}
      </span>
      <span className={styles.avatar} role="img" aria-label={`${entry.playerName}'s avatar`}>
        {avatarEmoji(entry.avatarId)}
      </span>
      <span className={styles.who}>
        <span className={styles.name}>
          {entry.playerName}
          {entry.isCurrentPlayer && <span className={styles.youTag}>YOU</span>}
        </span>
        <span className={styles.sub}>
          Lv {entry.level} · {entry.country}
        </span>
      </span>
      <span className={styles.score}>{entry.score.toLocaleString()}</span>
    </div>
  );
}

function ObjectiveRow({ objective }: { objective: ChallengeObjective }) {
  return (
    <li className={`${styles.objective} ${objective.completed ? styles.objectiveDone : ''}`}>
      <span className={styles.objectiveMark} aria-hidden="true">
        {objective.completed ? '✓' : '•'}
      </span>
      <span className={styles.objectiveText}>
        {objective.description}
        {objective.target != null && objective.type !== 'clear-board' && (
          <span className={styles.objectiveTarget}> ({objective.target.toLocaleString()})</span>
        )}
      </span>
    </li>
  );
}

/**
 * Daily challenge screen — today's seeded board with objectives and rewards,
 * a 7-day completion calendar, the current streak and a live countdown to
 * the next challenge.
 */
export const DailyChallengePage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const player = usePlayerStore((state) => state.player);
  const { todayChallenge, isCompleted, calendarDays, calendarMonth, streak, timeUntilNext } =
    useDailyChallenge();

  useEffect(() => {
    if (!player) navigate('/profile-setup', { replace: true });
  }, [player, navigate]);

  const layoutName = useMemo(
    () => (todayChallenge ? getLayoutMeta(todayChallenge.layoutId).name : 'Daily Board'),
    [todayChallenge],
  );

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  if (!player) return null;
  if (!todayChallenge) {
    return (
      <div className={`page-container ${styles.page}`}>
        <div className="page-content">
          <p className={styles.loading}>Loading today's challenge…</p>
        </div>
      </div>
    );
  }

  const handlePlay = () => {
    if (isCompleted) {
      toast.info('You already completed today\'s challenge — come back tomorrow!');
      return;
    }
    navigate(`/game?mode=daily-challenge&layout=${todayChallenge.layoutId}`);
  };

  return (
    <div className={`page-container ${styles.page}`}>
      <div className={`page-content ${styles.content}`}>
        <header className={styles.header}>
          <span className={styles.backSlot}>
            <IconButton
              icon={<ArrowLeft size={20} />}
              label="Go back"
              variant="ghost"
              onClick={() => navigate('/modes')}
            />
          </span>
          <div className={styles.headerCopy}>
            <h1 className="page-title">Daily Challenge</h1>
            <p className="page-subtitle">{todayLabel}</p>
          </div>
        </header>

        <motion.div
          variants={listVariants}
          initial="hidden"
          animate="show"
          className={styles.stack}
        >
          {/* ── Today's challenge card ──────────────────────── */}
          <motion.section
            variants={itemVariants}
            className={`${styles.hero} ${isCompleted ? styles.heroDone : ''}`}
            aria-label="Today's challenge"
          >
            <div className={styles.heroTop}>
              <p className="section-title">{isCompleted ? 'Completed' : 'Today\'s Board'}</p>
              <span className={`badge ${isCompleted ? 'badge-jade' : 'badge-gold'}`}>
                {isCompleted ? '✓ Done' : 'New'}
              </span>
            </div>
            <h2 className={styles.heroTitle}>{layoutName}</h2>
            <p className={styles.heroMeta}>
              {todayChallenge.difficulty} difficulty · one attempt a day
            </p>

            <div className={styles.rewardRow}>
              <CurrencyBadge type="coins" amount={todayChallenge.reward.coins ?? 0} size="sm" />
              <CurrencyBadge type="gems" amount={todayChallenge.reward.gems ?? 0} size="sm" />
              <CurrencyBadge type="xp" amount={todayChallenge.reward.xp ?? 0} size="sm" />
            </div>

            {isCompleted ? (
              <div className={styles.bestPanel}>
                <Trophy size={22} className={styles.bestIcon} aria-hidden="true" />
                <div className={styles.bestCopy}>
                  <p className={styles.bestTitle}>
                    Best score {todayChallenge.bestScore.toLocaleString()}
                  </p>
                  <p className={styles.bestSub}>
                    {todayChallenge.bestTime !== null
                      ? `Best time ${formatTime(todayChallenge.bestTime)}`
                      : 'No time recorded'}
                  </p>
                </div>
              </div>
            ) : (
              <div className={styles.playRow}>
                <PrimaryButton
                  variant="gold"
                  size="lg"
                  fullWidth
                  onClick={handlePlay}
                  leftIcon={<Play size={18} />}
                >
                  Play Today's Challenge
                </PrimaryButton>
              </div>
            )}
          </motion.section>

          {/* ── Objectives ─────────────────────────────────── */}
          <motion.section variants={itemVariants} aria-label="Challenge objectives">
            <div className={styles.sectionHead}>
              <Trophy size={15} className={styles.sectionIcon} aria-hidden="true" />
              <p className="section-title">Objectives</p>
            </div>
            <ul className={styles.objectives}>
              {todayChallenge.objectives.map((objective) => (
                <ObjectiveRow key={`${objective.type}-${objective.target ?? ''}`} objective={objective} />
              ))}
            </ul>
          </motion.section>

          {/* ── Streak + countdown ─────────────────────────── */}
          <motion.section
            variants={itemVariants}
            className={styles.statGrid}
            aria-label="Streak and countdown"
          >
            <div
              className={[
                'glass-panel',
                styles.statCard,
                streak > 0 ? styles.streakLive : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <Flame size={20} className={`${styles.statIcon} ${styles.streakIcon}`} aria-hidden="true" />
              <p className={styles.statValue}>{streak}</p>
              <p className={styles.statLabel}>day streak</p>
            </div>
            <div className={`glass-panel ${styles.statCard}`}>
              <Clock size={20} className={`${styles.statIcon} ${styles.clockIcon}`} aria-hidden="true" />
              <p className={styles.statValue}>{timeUntilNext}</p>
              <p className={styles.statLabel}>until next</p>
            </div>
          </motion.section>

          {/* ── 7-day calendar ─────────────────────────────── */}
          <motion.section variants={itemVariants} aria-label="Last 7 days">
            <div className={styles.sectionHead}>
              <CalendarDays size={15} className={styles.sectionIcon} aria-hidden="true" />
              <p className="section-title">Last 7 Days</p>
            </div>
            <div className={styles.weekGrid}>
              {calendarDays.map((day) => (
                <div
                  key={day.date}
                  className={[
                    styles.dayCell,
                    day.completed ? styles.dayCellDone : '',
                    day.isToday ? styles.dayCellToday : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  <span
                    className={styles.dayMark}
                    role="img"
                    aria-label={day.completed ? `${shortDateKey(day.date)} completed` : shortDateKey(day.date)}
                  >
                    {day.completed ? '★' : '·'}
                  </span>
                  <span className={styles.dayLabel}>{shortDateKey(day.date)}</span>
                </div>
              ))}
            </div>
          </motion.section>

          {/* ── Monthly calendar ───────────────────────────── */}
          <MonthlyCalendarSection calendarMonth={calendarMonth} />

          {/* ── Daily leaderboard ──────────────────────────── */}
          <motion.section variants={itemVariants} aria-label="Daily challenge leaderboard">
            <div className={styles.sectionHead}>
              <Medal size={15} className={styles.sectionIcon} aria-hidden="true" />
              <p className="section-title">Today's Best</p>
            </div>
            <div className={`glass-panel ${styles.board}`}>
              {getDailyChallengeLeaderboard().slice(0, 10).map((entry, index) => (
                <DailyLeaderboardRow key={`${entry.playerName}-${entry.rank}`} entry={entry} index={index} />
              ))}
            </div>
          </motion.section>
        </motion.div>
      </div>
    </div>
  );
};

export default DailyChallengePage;
