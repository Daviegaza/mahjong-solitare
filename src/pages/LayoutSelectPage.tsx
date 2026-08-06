import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { EmptyState, IconButton, LayoutCard, useToast } from '@/components/common';
import { layouts } from '@/data/layouts/index';
import { useGameStore } from '@/stores/useGameStore';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { buildGameConfig } from '@/utils/gameConfig';
import type { GameMode, LayoutDefinition, LayoutDifficulty, MatchHistory } from '@/types';
import styles from './LayoutSelectPage.module.css';

// ─── Filter tabs & sorting ───────────────────────────────────────────────────

type FilterKey = 'all' | LayoutDifficulty | 'completed' | 'new';

const FILTERS: readonly { key: FilterKey; label: string; icon: string }[] = [
  { key: 'all', label: 'All', icon: '🀄' },
  { key: 'beginner', label: 'Beginner', icon: '🌱' },
  { key: 'easy', label: 'Easy', icon: '🐢' },
  { key: 'medium', label: 'Medium', icon: '🏯' },
  { key: 'hard', label: 'Hard', icon: '🗼' },
  { key: 'completed', label: 'Completed', icon: '⭐' },
  { key: 'new', label: 'New', icon: '✨' },
];

type SortKey = 'difficulty' | 'name' | 'recent';

const SORTS: readonly { key: SortKey; label: string }[] = [
  { key: 'difficulty', label: 'Difficulty' },
  { key: 'name', label: 'Name' },
  { key: 'recent', label: 'Recent' },
];

const DIFFICULTY_ORDER: Record<LayoutDifficulty, number> = {
  beginner: 0,
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
  master: 5,
};

const MODE_LABEL: Record<GameMode, string> = {
  classic: 'Classic',
  'quick-play': 'Quick Play',
  'daily-challenge': 'Daily Challenge',
  'time-attack': 'Time Attack',
  zen: 'Zen',
  'limited-shuffle': 'Limited Shuffle',
  memory: 'Memory',
  adventure: 'Adventure',
};

/** Empty-state copy per filter tab. */
const EMPTY_COPY: Partial<Record<FilterKey, { title: string; description: string }>> = {
  completed: {
    title: 'No cleared boards yet',
    description: 'Finish a layout and it will show up here with your best time and score.',
  },
  new: {
    title: 'Every layout has been played',
    description: 'Great job — there is nothing new left to discover in this list.',
  },
};

const EMPTY_FALLBACK = {
  title: 'Nothing in this category',
  description: 'No layouts in this category yet. Try another filter.',
};

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' as const } },
};

/**
 * Progress summary for one layout, derived from the player's match history.
 */
interface LayoutProgress {
  completed: boolean;
  bestTime: number | null;
  bestScore: number;
  stars: number;
}

function computeProgress(layout: LayoutDefinition, history: MatchHistory[]): LayoutProgress {
  const entries = history.filter((entry) => entry.layoutId === layout.id);
  const cleared = entries.filter((entry) => entry.cleared);
  if (cleared.length === 0) {
    return { completed: false, bestTime: null, bestScore: 0, stars: 0 };
  }
  const bestScore = cleared.reduce((max, entry) => Math.max(max, entry.score), 0);
  const bestTime = cleared.reduce(
    (min, entry) => (entry.timeMs > 0 ? Math.min(min, entry.timeMs) : min),
    Number.MAX_SAFE_INTEGER,
  );
  // Stars: 1 for any clear, 2 for a strong score, 3 for a fast strong clear.
  let stars = 1;
  if (bestScore >= 12_000) stars = 2;
  if (bestScore >= 20_000 && bestTime <= 360_000) stars = 3;
  return {
    completed: true,
    bestTime: Number.isFinite(bestTime) ? bestTime : null,
    bestScore,
    stars,
  };
}

/**
 * Layout selection screen — lists every playable board for the chosen mode
 * with difficulty, size and personal bests, filterable by category.
 */
export const LayoutSelectPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const player = usePlayerStore((state) => state.player);
  const matchHistory = useProgressStore((state) => state.matchHistory);

  const mode = useMemo<GameMode>(() => {
    const state = location.state as { mode?: GameMode } | null;
    if (state?.mode) return state.mode;
    const query = new URLSearchParams(location.search).get('mode');
    return (query as GameMode | null) ?? 'classic';
  }, [location.state, location.search]);

  const [filter, setFilter] = useState<FilterKey>('all');
  const [sort, setSort] = useState<SortKey>('difficulty');

  const startGame = useGameStore((state) => state.startGame);

  useEffect(() => {
    if (!player) navigate('/profile-setup', { replace: true });
  }, [player, navigate]);

  const allLayouts = useMemo(() => Object.values(layouts), []);

  // Per-layout history helpers for the Completed / New tabs and Recent sort.
  const historySummary = useMemo(() => {
    const completed = new Set<string>();
    const played = new Set<string>();
    const lastPlayed = new Map<string, number>();
    for (const entry of matchHistory) {
      played.add(entry.layoutId);
      if (entry.cleared) completed.add(entry.layoutId);
      const time = new Date(entry.date).getTime();
      lastPlayed.set(
        entry.layoutId,
        Math.max(lastPlayed.get(entry.layoutId) ?? 0, time),
      );
    }
    return { completed, played, lastPlayed };
  }, [matchHistory]);

  const visibleLayouts = useMemo(() => {
    const filtered = allLayouts.filter((layout) => {
      switch (filter) {
        case 'completed':
          return historySummary.completed.has(layout.id);
        case 'new':
          return !historySummary.played.has(layout.id);
        case 'all':
          return true;
        default:
          return layout.difficulty === filter;
      }
    });

    const sorted = [...filtered];
    switch (sort) {
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'recent':
        sorted.sort(
          (a, b) =>
            (historySummary.lastPlayed.get(b.id) ?? 0) -
            (historySummary.lastPlayed.get(a.id) ?? 0),
        );
        break;
      case 'difficulty':
      default:
        sorted.sort(
          (a, b) =>
            DIFFICULTY_ORDER[a.difficulty] - DIFFICULTY_ORDER[b.difficulty] ||
            a.name.localeCompare(b.name),
        );
        break;
    }
    return sorted;
  }, [allLayouts, filter, sort, historySummary]);

  const level = player?.level ?? 1;
  const totalLocked = allLayouts.filter((layout) => level < layout.unlockLevel).length;
  const emptyCopy = EMPTY_COPY[filter] ?? EMPTY_FALLBACK;

  const handleSelect = (layout: LayoutDefinition) => {
    if (level < layout.unlockLevel) {
      toast.warning(`${layout.name} unlocks at level ${layout.unlockLevel}`);
      return;
    }
    // Build the session immediately so the game is ready when the page mounts.
    startGame(buildGameConfig(mode, layout.id));
    navigate(`/game?mode=${mode}&layout=${layout.id}`);
  };

  if (!player) return null;

  return (
    <div className={`page-container ${styles.page}`}>
      <div className={`page-content ${styles.content}`}>
        <header className={styles.header}>
          <IconButton
            icon={<ArrowLeft size={20} />}
            label="Go back"
            variant="ghost"
            onClick={() => navigate('/modes')}
          />
          <div className={styles.headerCopy}>
            <h1 className="page-title">Select a Layout</h1>
            <p className="page-subtitle">
              {MODE_LABEL[mode]} · {allLayouts.length} boards · {totalLocked > 0 ? `${totalLocked} locked` : 'all unlocked'}
            </p>
          </div>
        </header>

        {/* ── Category filter tabs ─────────────────────────── */}
        <div className="scrollable-row" role="tablist" aria-label="Layout categories">
          {FILTERS.map((tab) => {
            const active = tab.key === filter;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(tab.key)}
                className={`press-scale ${styles.pill} ${active ? styles.active : ''}`}
              >
                <span aria-hidden="true">{tab.icon}</span>
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* ── Sort options ─────────────────────────────────── */}
        <div className={styles.sortRow} role="group" aria-label="Sort layouts">
          <span className={styles.sortLabel}>Sort</span>
          {SORTS.map((option) => {
            const active = option.key === sort;
            return (
              <button
                key={option.key}
                type="button"
                onClick={() => setSort(option.key)}
                aria-pressed={active}
                className={`press-scale ${styles.pill} ${styles.sortPill} ${active ? styles.active : ''}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {/* ── Layout cards ─────────────────────────────────── */}
        <motion.div
          variants={listVariants}
          initial="hidden"
          animate="show"
          className={styles.list}
        >
          {visibleLayouts.map((layout) => {
            const progress = computeProgress(layout, matchHistory);
            return (
              <motion.div key={layout.id} variants={itemVariants}>
                <LayoutCard
                  layout={layout}
                  bestTime={progress.bestTime}
                  bestScore={progress.bestScore}
                  completed={progress.completed}
                  stars={progress.stars}
                  locked={level < layout.unlockLevel}
                  rewardMultiplier={layout.rewardMultiplier}
                  onSelect={handleSelect}
                />
              </motion.div>
            );
          })}
        </motion.div>

        {visibleLayouts.length === 0 && (
          <div className={styles.emptyWrap}>
            <EmptyState icon="🀄" title={emptyCopy.title} description={emptyCopy.description} />
          </div>
        )}

        {/* ── Difficulty legend ────────────────────────────── */}
        <div className={`glass-panel ${styles.legend}`}>
          <span className={styles.legendTitle}>Difficulty &amp; rewards</span>
          <span className="badge badge-jade">Beginner · 1×</span>
          <span className="badge badge-jade">Easy · 1.2×</span>
          <span className="badge badge-gold">Medium · 1.5×</span>
          <span className="badge badge-gold">Hard · 2×</span>
          <span className="badge badge-red">Expert · 3×</span>
          <span className="badge badge-red">Master · 5×</span>
        </div>
      </div>
    </div>
  );
};

export default LayoutSelectPage;
