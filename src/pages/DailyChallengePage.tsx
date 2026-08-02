import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, CalendarDays, Clock, Flame, Play, Trophy } from 'lucide-react';
import { CurrencyBadge, IconButton, PrimaryButton, useToast } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';
import { useDailyChallenge } from '@/hooks/useDailyChallenge';
import { getLayoutMeta } from '@/data/layouts';
import { formatTime } from '@/utils';
import type { ChallengeObjective } from '@/types';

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
  const { todayChallenge, isCompleted, calendarDays, streak, timeUntilNext } =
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
        </motion.div>
      </div>
    </div>
  );
};

export default DailyChallengePage;
