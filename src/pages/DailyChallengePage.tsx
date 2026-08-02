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
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <CalendarDays size={15} color="var(--color-gold-light)" aria-hidden="true" />
        <p
          style={{
            margin: 0,
            flex: 1,
            fontSize: 'var(--font-size-xs)',
            fontWeight: 700,
            letterSpacing: 2,
            textTransform: 'uppercase',
            color: 'var(--color-gold-light)',
          }}
        >
          {monthLabel}
        </p>
        <span style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.5)' }}>
          {completedCount}/{days.length} completed
        </span>
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gap: 4,
          background: 'rgba(255, 255, 255, 0.04)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: 14,
          padding: 8,
        }}
      >
        {WEEKDAY_LABELS.map((label, index) => (
          <span
            key={`${label}-${index}`}
            style={{
              textAlign: 'center',
              fontSize: 10,
              fontWeight: 700,
              color: 'rgba(245, 240, 232, 0.4)',
              paddingBottom: 4,
            }}
          >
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
            style={{
              aspectRatio: '1',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 'var(--font-size-xs)',
              fontWeight: day.isToday ? 800 : 600,
              color: day.isToday
                ? '#4a2c18'
                : day.completed
                  ? 'var(--color-green)'
                  : 'rgba(245, 240, 232, 0.55)',
              background: day.isToday
                ? 'linear-gradient(135deg, var(--color-gold), var(--color-gold-light))'
                : day.completed
                  ? 'rgba(39, 174, 96, 0.14)'
                  : 'rgba(255, 255, 255, 0.05)',
              border: `1px solid ${
                day.isToday
                  ? 'rgba(201, 168, 76, 0.7)'
                  : day.completed
                    ? 'rgba(39, 174, 96, 0.3)'
                    : 'rgba(255, 255, 255, 0.06)'
              }`,
            }}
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
  const medalColors = ['#FFD700', '#C0C0C0', '#CD7F32'];
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '9px 12px',
        background: entry.isCurrentPlayer
          ? 'rgba(201, 168, 76, 0.14)'
          : index % 2 === 0
            ? 'rgba(255, 255, 255, 0.03)'
            : 'transparent',
        borderLeft: entry.isCurrentPlayer ? '3px solid var(--color-gold)' : '3px solid transparent',
      }}
    >
      <span
        style={{
          width: 22,
          textAlign: 'center',
          fontWeight: 800,
          fontSize: 'var(--font-size-sm)',
          color: topThree ? medalColors[index] : 'rgba(245, 240, 232, 0.4)',
        }}
        aria-hidden="true"
      >
        {topThree ? ['🥇', '🥈', '🥉'][index] : entry.rank}
      </span>
      <span
        style={{
          width: 30,
          height: 30,
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.1)',
          border: '1px solid rgba(255, 255, 255, 0.12)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 15,
          flexShrink: 0,
        }}
        role="img"
        aria-label={`${entry.playerName}'s avatar`}
      >
        {avatarEmoji(entry.avatarId)}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span
          style={{
            display: 'block',
            fontSize: 'var(--font-size-sm)',
            fontWeight: 600,
            color: '#f5f0e8',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {entry.playerName}
          {entry.isCurrentPlayer && (
            <span
              style={{
                marginLeft: 6,
                fontSize: 9,
                fontWeight: 700,
                padding: '1px 6px',
                borderRadius: 'var(--radius-full)',
                background: 'var(--color-gold)',
                color: '#4a2c18',
              }}
            >
              YOU
            </span>
          )}
        </span>
        <span style={{ display: 'block', fontSize: 10, color: 'rgba(245, 240, 232, 0.4)' }}>
          Lv {entry.level} · {entry.country}
        </span>
      </span>
      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 800, color: 'var(--color-gold-light)' }}>
        {entry.score.toLocaleString()}
      </span>
    </div>
  );
}

function ObjectiveRow({ objective }: { objective: ChallengeObjective }) {
  return (
    <li
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '10px 12px',
        borderRadius: 12,
        background: 'rgba(255, 255, 255, 0.05)',
        border: '1px solid rgba(255, 255, 255, 0.07)',
      }}
    >
      <span
        style={{
          width: 26,
          height: 26,
          borderRadius: 'var(--radius-full)',
          background: objective.completed ? 'var(--color-jade)' : 'rgba(255, 255, 255, 0.08)',
          color: '#fff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 'var(--font-size-xs)',
          fontWeight: 800,
          flexShrink: 0,
        }}
        aria-hidden="true"
      >
        {objective.completed ? '✓' : '•'}
      </span>
      <span style={{ fontSize: 'var(--font-size-sm)', color: '#f5f0e8', flex: 1 }}>
        {objective.description}
        {objective.target != null && objective.type !== 'clear-board' && (
          <span style={{ color: 'var(--color-gold-light)', fontWeight: 700 }}>
            {' '}
            ({objective.target.toLocaleString()})
          </span>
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
      <div className="page-container" style={{ background: 'var(--color-bg-dark)' }}>
        <div className="page-content">
          <p style={{ color: 'var(--color-text-muted)' }}>Loading today's challenge…</p>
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
            onClick={() => navigate('/modes')}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ margin: 0, fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: '#f5f0e8' }}>
              Daily Challenge
            </h1>
            <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.55)' }}>
              {todayLabel}
            </p>
          </div>
        </header>

        <motion.div
          variants={listVariants}
          initial="hidden"
          animate="show"
          style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          {/* ── Today's challenge card ──────────────────────── */}
          <motion.section
            variants={itemVariants}
            style={{
              background: 'linear-gradient(120deg, rgba(201, 168, 76, 0.22), rgba(201, 168, 76, 0.08), rgba(201, 168, 76, 0.22))',
              border: '1px solid rgba(201, 168, 76, 0.45)',
              borderRadius: 20,
              padding: '18px 16px',
              boxShadow: 'var(--shadow-gold)',
            }}
            aria-label="Today's challenge"
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <p
                style={{
                  margin: 0,
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 700,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  color: 'var(--color-gold-light)',
                }}
              >
                {isCompleted ? 'Completed' : 'Today\'s Board'}
              </p>
              <span className={`badge ${isCompleted ? 'badge-jade' : 'badge-gold'}`}>
                {isCompleted ? '✓ Done' : 'New'}
              </span>
            </div>
            <h2 style={{ margin: '10px 0 2px', fontSize: 'var(--font-size-2xl)', fontWeight: 800, color: '#f5e7b2' }}>
              {layoutName}
            </h2>
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.65)' }}>
              {todayChallenge.difficulty} difficulty · one attempt a day
            </p>

            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <CurrencyBadge type="coins" amount={todayChallenge.reward.coins ?? 0} size="sm" />
              <CurrencyBadge type="gems" amount={todayChallenge.reward.gems ?? 0} size="sm" />
              <CurrencyBadge type="xp" amount={todayChallenge.reward.xp ?? 0} size="sm" />
            </div>

            {isCompleted ? (
              <div
                style={{
                  marginTop: 14,
                  padding: '12px 14px',
                  borderRadius: 14,
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <Trophy size={22} color="var(--color-gold)" aria-hidden="true" />
                <div style={{ flex: 1 }}>
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 700, color: '#f5e7b2' }}>
                    Best score {todayChallenge.bestScore.toLocaleString()}
                  </p>
                  <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.55)' }}>
                    {todayChallenge.bestTime !== null
                      ? `Best time ${formatTime(todayChallenge.bestTime)}`
                      : 'No time recorded'}
                  </p>
                </div>
              </div>
            ) : (
              <div style={{ marginTop: 14 }}>
                <PrimaryButton variant="gold" fullWidth onClick={handlePlay} leftIcon={<Play size={18} />}>
                  Play Today's Challenge
                </PrimaryButton>
              </div>
            )}
          </motion.section>

          {/* ── Objectives ─────────────────────────────────── */}
          <motion.section variants={itemVariants} aria-label="Challenge objectives">
            <p
              style={{
                margin: '0 0 8px',
                fontSize: 'var(--font-size-xs)',
                fontWeight: 700,
                letterSpacing: 2,
                textTransform: 'uppercase',
                color: 'var(--color-gold-light)',
              }}
            >
              Objectives
            </p>
            <ul style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 0, margin: 0 }}>
              {todayChallenge.objectives.map((objective) => (
                <ObjectiveRow key={`${objective.type}-${objective.target ?? ''}`} objective={objective} />
              ))}
            </ul>
          </motion.section>

          {/* ── Streak + countdown ─────────────────────────── */}
          <motion.section
            variants={itemVariants}
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 12,
            }}
            aria-label="Streak and countdown"
          >
            <div
              style={{
                padding: '14px',
                borderRadius: 16,
                background: 'rgba(255, 255, 255, 0.055)',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                textAlign: 'center',
              }}
            >
              <Flame size={20} color="var(--color-warning)" style={{ margin: '0 auto 6px' }} aria-hidden="true" />
              <p style={{ margin: 0, fontSize: 'var(--font-size-xl)', fontWeight: 800, color: '#f5e7b2' }}>
                {streak}
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.55)' }}>
                day streak
              </p>
            </div>
            <div
              style={{
                padding: '14px',
                borderRadius: 16,
                background: 'rgba(255, 255, 255, 0.055)',
                border: '1px solid rgba(255, 255, 255, 0.09)',
                textAlign: 'center',
              }}
            >
              <Clock size={20} color="var(--color-gold)" style={{ margin: '0 auto 6px' }} aria-hidden="true" />
              <p style={{ margin: 0, fontSize: 'var(--font-size-xl)', fontWeight: 800, color: '#f5e7b2' }}>
                {timeUntilNext}
              </p>
              <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.55)' }}>
                until next
              </p>
            </div>
          </motion.section>

          {/* ── 7-day calendar ─────────────────────────────── */}
          <motion.section variants={itemVariants} aria-label="Last 7 days">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <CalendarDays size={15} color="var(--color-gold-light)" aria-hidden="true" />
              <p
                style={{
                  margin: 0,
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 700,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  color: 'var(--color-gold-light)',
                }}
              >
                Last 7 Days
              </p>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gap: 6,
              }}
            >
              {calendarDays.map((day) => (
                <div
                  key={day.date}
                  style={{
                    padding: '10px 2px',
                    borderRadius: 12,
                    textAlign: 'center',
                    background: day.isToday
                      ? 'rgba(201, 168, 76, 0.18)'
                      : day.completed
                        ? 'rgba(39, 174, 96, 0.16)'
                        : 'rgba(255, 255, 255, 0.045)',
                    border: `1px solid ${
                      day.isToday ? 'rgba(201, 168, 76, 0.5)' : 'rgba(255, 255, 255, 0.07)'
                    }`,
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      fontSize: 'var(--font-size-sm)',
                      fontWeight: 700,
                      color: day.completed ? 'var(--color-green)' : 'rgba(245, 240, 232, 0.7)',
                    }}
                    role="img"
                    aria-label={day.completed ? `${shortDateKey(day.date)} completed` : shortDateKey(day.date)}
                  >
                    {day.completed ? '★' : '·'}
                  </span>
                  <span style={{ display: 'block', fontSize: 10, color: 'rgba(245, 240, 232, 0.45)' }}>
                    {shortDateKey(day.date)}
                  </span>
                </div>
              ))}
            </div>
          </motion.section>

          {/* ── Monthly calendar ───────────────────────────── */}
          <MonthlyCalendarSection calendarMonth={calendarMonth} />

          {/* ── Daily leaderboard ──────────────────────────── */}
          <motion.section variants={itemVariants} aria-label="Daily challenge leaderboard">
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              <Medal size={15} color="var(--color-gold-light)" aria-hidden="true" />
              <p
                style={{
                  margin: 0,
                  fontSize: 'var(--font-size-xs)',
                  fontWeight: 700,
                  letterSpacing: 2,
                  textTransform: 'uppercase',
                  color: 'var(--color-gold-light)',
                }}
              >
                Today's Best
              </p>
            </div>
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                background: 'rgba(255, 255, 255, 0.04)',
              }}
            >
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
