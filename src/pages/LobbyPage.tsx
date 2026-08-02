import React, { useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Settings } from 'lucide-react';
import { CurrencyBadge, LevelProgress, IconButton, PrimaryButton } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';
import { useDailyChallenge, useResumeGame } from '@/hooks';
import { defaultAvatars } from '@/data/mock/player';
import { ADVENTURE_REGIONS } from '@/data/adventure';
import { MISSIONS } from '@/constants';
import type { MissionTemplate } from '@/constants';
import type { Reward } from '@/types';

const LAYOUT_NAMES: Record<string, string> = {
  // Daily challenge pool
  turtle: 'Turtle Garden',
  dragon: 'Dragon',
  crane: 'Crane',
  lotus: 'Lotus',
  pagoda: 'Pagoda',
  jade: 'Jade Garden',
  phoenix: 'Phoenix',
  temple: 'Temple',
  garden: 'Zen Garden',
  bridge: 'Bridge',
  // Adventure layouts
  'beginner-flat': 'Gentle Beginnings',
  'mini-turtle': 'Little Turtle',
  butterfly: 'Butterfly Meadows',
  'classic-stack': 'Classic Stack',
  heart: 'Heart of the Garden',
  fish: 'Coral Fish',
  fortress: 'Sand Fortress',
  spiral: 'Whirling Dunes',
};

const MODE_LABELS: Record<string, string> = {
  classic: 'Classic Mode',
  'quick-play': 'Quick Play',
  'daily-challenge': 'Daily Challenge',
  'time-attack': 'Time Attack',
  zen: 'Zen Mode',
  'limited-shuffle': 'Limited Shuffle',
  memory: 'Memory Match',
  adventure: 'Adventure',
};

const QUICK_ACTIONS = [
  { id: 'quick-play', icon: '▶️', label: 'Quick Play', description: 'Instant matching fun' },
  { id: 'classic', icon: '🏯', label: 'Classic Mode', description: 'The timeless original' },
  { id: 'time-attack', icon: '⚡', label: 'Time Attack', description: 'Beat the clock' },
  { id: 'zen', icon: '🧘', label: 'Zen Mode', description: 'No timer, pure calm' },
] as const;

function formatLayoutName(layoutId: string): string {
  return LAYOUT_NAMES[layoutId] ?? layoutId;
}

function formatModeLabel(mode: string): string {
  return MODE_LABELS[mode] ?? mode;
}

function formatReward(reward: Reward): string {
  if (reward.coins) return `🪙 ${reward.coins}`;
  if (reward.gems) return `💎 ${reward.gems}`;
  if (reward.hintTokens) return `💡 ${reward.hintTokens}`;
  if (reward.shuffleTokens) return `🔀 ${reward.shuffleTokens}`;
  if (reward.xp) return `✨ ${reward.xp} XP`;
  return '';
}

function greetingForHour(hour: number): string {
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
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
      {children}
    </p>
  );
}

function SectionCard({
  children,
  gold = false,
  style,
}: {
  children: React.ReactNode;
  gold?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={{
        background: gold
          ? 'linear-gradient(135deg, rgba(232, 182, 60, 0.16), rgba(139, 94, 60, 0.08))'
          : 'rgba(255, 255, 255, 0.055)',
        border: `1px solid ${gold ? 'rgba(232, 182, 60, 0.45)' : 'rgba(255, 255, 255, 0.09)'}`,
        borderRadius: 20,
        padding: '16px 16px 18px',
        boxShadow: '0 10px 28px rgba(0, 0, 0, 0.22)',
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/**
 * Main game lobby — the home screen players return to. Shows the player
 * summary, currencies, resume/daily cards, quick actions, adventure teaser
 * and a mission preview.
 */
export const LobbyPage: React.FC = () => {
  const navigate = useNavigate();
  const player = usePlayerStore((state) => state.player);
  const { todayChallenge, isCompleted, streak, timeUntilNext } = useDailyChallenge();
  const { hasActiveGame, savedSession } = useResumeGame();

  // Deep-link guard: the lobby needs a player profile.
  useEffect(() => {
    if (!player) navigate('/profile-setup', { replace: true });
  }, [player, navigate]);

  const avatarEmoji = useMemo(
    () => defaultAvatars.find((avatar) => avatar.id === player?.avatarId)?.emoji ?? '🐼',
    [player?.avatarId],
  );

  const missionList = useMemo(() => {
    if (!player) return [];
    const templates: MissionTemplate[] = [
      MISSIONS.DAILY[0], // Daily Clear (clear any board)
      MISSIONS.DAILY[1], // Pair Collector (match 80 pairs)
      MISSIONS.DAILY[2], // Score Hunter (4,000 points in one game)
      MISSIONS.DAILY[5], // Lucky Session (play 3 games)
    ];
    const progressFor = (template: MissionTemplate): number => {
      switch (template.id) {
        case 'daily-clear-board':
          return player.boardsCleared;
        case 'daily-match-pairs':
          return player.totalPairsMatched;
        case 'daily-target-score':
          return player.highestScore;
        case 'daily-play-games':
          return player.boardsPlayed;
        default:
          return 0;
      }
    };
    return templates.map((template) => ({
      ...template,
      progress: Math.min(progressFor(template), template.target),
    }));
  }, [player]);

  const currentMission = missionList.find((mission) => mission.progress < mission.target) ?? missionList[0];
  const nextMission = missionList[(missionList.indexOf(currentMission) + 1) % missionList.length];

  if (!player) return null;

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const totalPairs = Math.max(savedSession?.totalPairs ?? 1, 1);
  const pairsMatched = Math.min(savedSession?.pairsMatched ?? 0, totalPairs);
  const resumeProgress = savedSession ? pairsMatched / totalPairs : 0;

  const region = ADVENTURE_REGIONS[0];
  const unlockedLevels = region.levels.filter((level) => level.unlocked).length;
  const regionProgress = region.totalStars > 0 ? region.starsEarned / region.totalStars : unlockedLevels / region.levels.length;

  return (
    <div
      className="page-container"
      style={{
        background: 'linear-gradient(180deg, #16352a 0%, #1a2a3e 55%, #141428 100%)',
      }}
    >
      <div
        className="page-content"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
          color: 'var(--color-text-inverse)',
        }}
      >
        <motion.div variants={listVariants} initial="hidden" animate="show">
          {/* ── Player greeting ─────────────────────────────── */}
          <motion.section variants={itemVariants}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 'var(--radius-full)',
                  background: 'linear-gradient(135deg, var(--color-jade), var(--color-jade-dark))',
                  border: '2px solid var(--color-gold)',
                  boxShadow: 'var(--shadow-gold)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                  flexShrink: 0,
                }}
                role="img"
                aria-label={`${player.name}'s avatar`}
              >
                <span aria-hidden="true">{avatarEmoji}</span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.6)' }}>
                  {greetingForHour(new Date().getHours())}
                </p>
                <h1
                  style={{
                    margin: 0,
                    fontSize: 'var(--font-size-2xl)',
                    fontWeight: 800,
                    color: '#f5f0e8',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {player.name}
                </h1>
              </div>
              <IconButton
                icon={<Settings size={20} />}
                label="Settings"
                variant="ghost"
                onClick={() => navigate('/settings')}
              />
            </div>
            <div style={{ marginTop: 14 }}>
              <LevelProgress level={player.level} currentXp={player.xp} />
            </div>
          </motion.section>

          {/* ── Currency row ────────────────────────────────── */}
          <motion.section
            variants={itemVariants}
            style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}
            aria-label="Your currencies"
          >
            <CurrencyBadge type="coins" amount={player.coins} />
            <CurrencyBadge type="gems" amount={player.gems} />
            <CurrencyBadge type="hint-tokens" amount={player.hintTokens} />
            <CurrencyBadge type="shuffle-tokens" amount={player.shuffleTokens} />
          </motion.section>

          {/* ── Continue game ───────────────────────────────── */}
          {hasActiveGame && savedSession && (
            <motion.section variants={itemVariants}>
              <SectionCard gold>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <SectionLabel>Continue Game</SectionLabel>
                    <h3
                      style={{
                        margin: '6px 0 2px',
                        fontSize: 'var(--font-size-lg)',
                        fontWeight: 700,
                        color: '#f5f0e8',
                      }}
                    >
                      {formatLayoutName(savedSession.layoutId)}
                    </h3>
                    <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.6)' }}>
                      {formatModeLabel(savedSession.mode)} · {pairsMatched} of {totalPairs} pairs
                    </p>
                  </div>
                  <PrimaryButton variant="gold" onClick={() => navigate('/game')}>
                    Resume
                  </PrimaryButton>
                </div>
                <div className="progress-bar" style={{ marginTop: 12, background: 'rgba(0, 0, 0, 0.25)' }}>
                  <div
                    className="progress-bar-fill gold"
                    style={{ width: `${Math.round(resumeProgress * 100)}%` }}
                  />
                </div>
              </SectionCard>
            </motion.section>
          )}

          {/* ── Daily challenge ─────────────────────────────── */}
          <motion.section variants={itemVariants}>
            <motion.div
              style={{
                background:
                  'linear-gradient(120deg, rgba(232, 182, 60, 0.22), rgba(201, 168, 76, 0.10), rgba(232, 182, 60, 0.22))',
                backgroundSize: '200% 200%',
                border: '1px solid rgba(232, 182, 60, 0.45)',
                borderRadius: 20,
                padding: '16px 16px 18px',
                boxShadow: '0 10px 28px rgba(0, 0, 0, 0.22)',
              }}
              animate={{ backgroundPosition: ['0% 0%', '100% 100%', '0% 0%'] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'linear' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <SectionLabel>Daily Challenge</SectionLabel>
                <span
                  className={`badge ${isCompleted ? 'badge-jade' : 'badge-red'}`}
                >
                  {isCompleted ? '✓ Completed' : 'New'}
                </span>
              </div>
              <h3
                style={{
                  margin: '8px 0 2px',
                  fontSize: 'var(--font-size-xl)',
                  fontWeight: 800,
                  color: '#f5e7b2',
                }}
              >
                {formatLayoutName(todayChallenge?.layoutId ?? 'turtle')}
              </h3>
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'rgba(245, 240, 232, 0.65)' }}>
                {todayLabel} · {todayChallenge?.difficulty ?? 'medium'} difficulty
              </p>
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <CurrencyBadge type="coins" amount={todayChallenge?.reward.coins ?? 100} size="sm" />
                <CurrencyBadge type="gems" amount={todayChallenge?.reward.gems ?? 5} size="sm" />
                <CurrencyBadge type="xp" amount={todayChallenge?.reward.xp ?? 50} size="sm" />
              </div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, gap: 12 }}>
                <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: '#f5e7b2' }}>
                  {streak > 0 ? `🔥 ${streak}-day streak` : 'Start today to build your streak'}
                </span>
                <PrimaryButton variant="gold" onClick={() => navigate('/daily-challenge')}>
                  Play
                </PrimaryButton>
              </div>
              <p style={{ margin: '10px 0 0', fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.5)' }}>
                Next challenge in {timeUntilNext}
              </p>
            </motion.div>
          </motion.section>

          {/* ── Quick actions ───────────────────────────────── */}
          <motion.section
            variants={itemVariants}
            style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12 }}
          >
            {QUICK_ACTIONS.map((action) => (
              <button
                key={action.id}
                type="button"
                onClick={() => navigate('/modes', { state: { initialMode: action.id } })}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'flex-start',
                  gap: 6,
                  padding: '16px 14px',
                  borderRadius: 18,
                  background: 'rgba(255, 255, 255, 0.055)',
                  border: '1px solid rgba(255, 255, 255, 0.09)',
                  boxShadow: '0 8px 22px rgba(0, 0, 0, 0.2)',
                  textAlign: 'left',
                  transition: 'transform var(--transition-fast), box-shadow var(--transition-fast)',
                }}
              >
                <span aria-hidden="true" style={{ fontSize: 30 }}>
                  {action.icon}
                </span>
                <span style={{ fontSize: 'var(--font-size-base)', fontWeight: 700, color: '#f5f0e8' }}>
                  {action.label}
                </span>
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.55)' }}>
                  {action.description}
                </span>
              </button>
            ))}
          </motion.section>

          {/* ── Adventure teaser ────────────────────────────── */}
          <motion.section variants={itemVariants}>
            <SectionCard>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 'var(--radius-lg)',
                    background: `${region.color}26`,
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 26,
                    flexShrink: 0,
                  }}
                  aria-hidden="true"
                >
                  {region.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <SectionLabel>Adventure</SectionLabel>
                  <h3 style={{ margin: '4px 0 0', fontSize: 'var(--font-size-lg)', fontWeight: 700, color: '#f5f0e8' }}>
                    {region.name}
                  </h3>
                  <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.55)' }}>
                    {unlockedLevels} of {region.levels.length} levels unlocked · ★ {region.starsEarned}/{region.totalStars}
                  </p>
                </div>
              </div>
              <div className="progress-bar" style={{ marginTop: 12, background: 'rgba(0, 0, 0, 0.25)' }}>
                <div
                  className="progress-bar-fill jade"
                  style={{ width: `${Math.round(Math.min(regionProgress, 1) * 100)}%` }}
                />
              </div>
              <div style={{ marginTop: 14 }}>
                <PrimaryButton variant="primary" fullWidth onClick={() => navigate('/adventure')}>
                  Explore Adventure
                </PrimaryButton>
              </div>
            </SectionCard>
          </motion.section>

          {/* ── Mission preview ─────────────────────────────── */}
          {currentMission && nextMission && (
            <motion.section variants={itemVariants}>
              <SectionCard>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <SectionLabel>Missions</SectionLabel>
                  <button
                    type="button"
                    onClick={() => navigate('/missions')}
                    style={{
                      fontSize: 'var(--font-size-xs)',
                      fontWeight: 700,
                      color: 'var(--color-gold-light)',
                      padding: '4px 6px',
                    }}
                  >
                    View all →
                  </button>
                </div>

                {/* Current mission */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 12 }}>
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 'var(--radius-lg)',
                      background: 'rgba(255, 255, 255, 0.07)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      flexShrink: 0,
                    }}
                    aria-hidden="true"
                  >
                    {currentMission.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                      <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, color: '#f5f0e8' }}>
                        {currentMission.title}
                      </span>
                      <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-gold-light)' }}>
                        {currentMission.progress}/{currentMission.target}
                      </span>
                    </div>
                    <div className="progress-bar" style={{ marginTop: 8, background: 'rgba(0, 0, 0, 0.25)' }}>
                      <div
                        className="progress-bar-fill gold"
                        style={{ width: `${Math.round((currentMission.progress / currentMission.target) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <span className="badge badge-gold">{formatReward(currentMission.reward)}</span>
                </div>

                {/* Next mission */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    marginTop: 14,
                    paddingTop: 14,
                    borderTop: '1px solid rgba(255, 255, 255, 0.07)',
                    opacity: 0.55,
                  }}
                >
                  <div
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 'var(--radius-lg)',
                      background: 'rgba(255, 255, 255, 0.05)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 22,
                      flexShrink: 0,
                      filter: 'grayscale(1)',
                    }}
                    aria-hidden="true"
                  >
                    {nextMission.icon}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p style={{ margin: 0, fontSize: 'var(--font-size-xs)', color: 'rgba(245, 240, 232, 0.5)' }}>
                      Next mission
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: 'var(--font-size-sm)', fontWeight: 600, color: '#f5f0e8' }}>
                      {nextMission.title}
                    </p>
                  </div>
                  <span className="badge" style={{ background: 'rgba(255, 255, 255, 0.08)' }}>
                    🔒 Locked
                  </span>
                </div>
              </SectionCard>
            </motion.section>
          )}
        </motion.div>
      </div>
    </div>
  );
};

export default LobbyPage;
