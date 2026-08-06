import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Crown, Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { MobileHeader } from '@/components/navigation/MobileHeader';
import { EmptyState } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';
import {
  getCountryLeaderboard,
  getDailyChallengeLeaderboard,
  getFastestTimeLeaderboard,
  getFriendsLeaderboard,
  getGlobalLeaderboard,
  getHighestComboLeaderboard,
  getLongestStreakLeaderboard,
  getMostBoardsLeaderboard,
  getWeeklyLeaderboard,
} from '@/data/mock/leaderboards';
import { defaultAvatars, defaultCountries } from '@/data/mock/player';
import { formatNumber } from '@/utils/format';
import { formatTime } from '@/utils';
import type { LeaderboardCategory, LeaderboardEntry } from '@/types';
import styles from './LeaderboardPage.module.css';

const AVATAR_EMOJI: Record<string, string> = Object.fromEntries(
  defaultAvatars.map((avatar) => [avatar.id, avatar.emoji]),
);

const COUNTRY_FLAGS: Record<string, string> = Object.fromEntries(
  defaultCountries.map((country) => [country.code, country.flag]),
);

function avatarEmoji(avatarId: string): string {
  return AVATAR_EMOJI[avatarId] ?? '🐼';
}

/** Falls back to regional-indicator flags for codes missing from the list. */
function countryFlag(code: string): string {
  const flag = COUNTRY_FLAGS[code];
  if (flag) return flag;
  return code
    .toUpperCase()
    .replace(/[A-Z]/g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

const CATEGORIES: { id: LeaderboardCategory; label: string }[] = [
  { id: 'global-score', label: 'Global' },
  { id: 'country-score', label: 'Country' },
  { id: 'friends', label: 'Friends' },
  { id: 'weekly-score', label: 'Weekly' },
  { id: 'daily-challenge', label: 'Daily Challenge' },
  { id: 'fastest-time', label: 'Fastest Time' },
  { id: 'most-boards', label: 'Most Boards' },
  { id: 'highest-combo', label: 'Highest Combo' },
  { id: 'longest-streak', label: 'Longest Streak' },
];

const CATEGORY_GETTERS: Record<LeaderboardCategory, (country: string) => LeaderboardEntry[]> = {
  'global-score': () => getGlobalLeaderboard(),
  'country-score': (country) => getCountryLeaderboard(country),
  friends: () => getFriendsLeaderboard(),
  'weekly-score': () => getWeeklyLeaderboard(),
  'daily-challenge': () => getDailyChallengeLeaderboard(),
  'fastest-time': () => getFastestTimeLeaderboard(),
  'most-boards': () => getMostBoardsLeaderboard(),
  'highest-combo': () => getHighestComboLeaderboard(),
  'longest-streak': () => getLongestStreakLeaderboard(),
};

/** Deterministic pseudo rank-change per category + rank (stable across renders). */
function rankChange(categoryId: string, rank: number): number {
  let seed = categoryId.length * 131 + rank * 17;
  seed = (Math.imul(seed, 1103515245) + 12345) >>> 0;
  return (seed % 13) - 6; // -6..+6
}

function formatValue(categoryId: LeaderboardCategory, entry: LeaderboardEntry): string {
  switch (categoryId) {
    case 'fastest-time':
      return formatTime((entry.time ?? entry.score) * 1000);
    case 'longest-streak':
      return `${entry.streak ?? entry.score} days`;
    case 'highest-combo':
      return `${entry.score}× combo`;
    case 'most-boards':
      return `${formatNumber(entry.score)} boards`;
    default:
      return formatNumber(entry.score);
  }
}

const PODIUM_BORDERS: Record<1 | 2 | 3, string> = {
  1: 'var(--color-gold)',
  2: '#b8bcc4',
  3: '#c98a5a',
};

function PodiumSlot({
  entry,
  categoryId,
  place,
}: {
  entry: LeaderboardEntry;
  categoryId: LeaderboardCategory;
  place: 1 | 2 | 3;
}) {
  const isFirst = place === 1;
  const avatarSize = isFirst ? 88 : 66;

  return (
    <motion.div
      className={`${styles.podiumSlot} ${isFirst ? styles.podiumFirst : ''}`}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: place * 0.07, duration: 0.3, ease: 'easeOut' }}
    >
      <div className={styles.podiumBadge} aria-hidden="true">
        {isFirst ? (
          <Crown size={24} className={styles.crown} />
        ) : (
          <span className={styles.medal}>{place === 2 ? '🥈' : '🥉'}</span>
        )}
      </div>
      <div
        className={styles.podiumAvatar}
        role="img"
        aria-label={`${entry.playerName}, rank ${place}`}
        style={{
          width: avatarSize,
          height: avatarSize,
          fontSize: avatarSize * 0.5,
          border: `3px solid ${PODIUM_BORDERS[place]}`,
          boxShadow: isFirst ? 'var(--shadow-gold)' : 'var(--shadow-md)',
        }}
      >
        <span aria-hidden="true">{avatarEmoji(entry.avatarId)}</span>
      </div>
      <span className={styles.podiumName}>{entry.playerName}</span>
      <span className={styles.podiumLevel}>Lv {entry.level}</span>
      <span className={styles.podiumValue}>{formatValue(categoryId, entry)}</span>
    </motion.div>
  );
}

function EntryRow({
  entry,
  categoryId,
  highlight = false,
}: {
  entry: LeaderboardEntry;
  categoryId: LeaderboardCategory;
  highlight?: boolean;
}) {
  const change = rankChange(categoryId, entry.rank);

  return (
    <div className={`${styles.row} ${highlight ? styles.highlight : ''}`}>
      <span className={styles.rank}>{entry.rank > 0 ? `#${entry.rank}` : '—'}</span>
      <span
        className={styles.avatar}
        role="img"
        aria-label={`${entry.playerName}'s avatar`}
      >
        <span aria-hidden="true">{avatarEmoji(entry.avatarId)}</span>
      </span>
      <div className={styles.mid}>
        <span className={styles.name}>{entry.playerName}</span>
        <span className={styles.flag} title={entry.country} aria-label={`Country ${entry.country}`}>
          {countryFlag(entry.country)}
        </span>
        {highlight && <span className="badge badge-gold">You</span>}
      </div>
      <span className={styles.levelBadge}>Lv {entry.level}</span>
      <span
        className={`${styles.change} ${
          change > 0 ? styles.changeUp : change < 0 ? styles.changeDown : styles.changeFlat
        }`}
      >
        {change > 0 ? (
          <TrendingUp size={13} />
        ) : change < 0 ? (
          <TrendingDown size={13} />
        ) : (
          <Minus size={13} />
        )}
        {change !== 0 ? Math.abs(change) : '—'}
      </span>
      <span className={styles.value}>{formatValue(categoryId, entry)}</span>
    </div>
  );
}

/**
 * Leaderboards page — podium for the top 3, a scrollable list of the
 * remaining entries per category and a sticky row pinning the current
 * player's rank at the bottom.
 */
export const LeaderboardPage: React.FC = () => {
  const player = usePlayerStore((state) => state.player);
  const [activeId, setActiveId] = useState<LeaderboardCategory>('global-score');

  const entries = useMemo(
    () => CATEGORY_GETTERS[activeId](player?.country ?? 'US'),
    [activeId, player?.country],
  );

  const podium = entries.slice(0, 3);
  const rest = entries.slice(3);
  const myEntry = entries.find((entry) => entry.isCurrentPlayer) ?? null;

  const stickyEntry: LeaderboardEntry = myEntry ?? {
    rank: 0,
    playerName: player?.name ?? 'You',
    avatarId: player?.avatarId ?? 'panda',
    country: player?.country ?? 'US',
    level: player?.level ?? 1,
    score: 0,
    isCurrentPlayer: true,
  };

  return (
    <div className={`page-container ${styles.page}`}>
      <MobileHeader title="Leaderboards" showBack dark />

      <div className={styles.tabsRow} role="tablist" aria-label="Leaderboard categories">
        {CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={activeId === category.id}
            className={`${styles.tab} ${activeId === category.id ? styles.tabActive : ''}`}
            onClick={() => setActiveId(category.id)}
          >
            {category.label}
          </button>
        ))}
      </div>

      <div className={styles.content}>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeId}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
          >
            {podium.length > 0 && (
              <div className={styles.podium}>
                {[1, 0, 2].map((index) => {
                  const entry = podium[index];
                  if (!entry) return null;
                  return (
                    <PodiumSlot
                      key={entry.rank}
                      entry={entry}
                      categoryId={activeId}
                      place={(index + 1) as 1 | 2 | 3}
                    />
                  );
                })}
              </div>
            )}

            {rest.length === 0 && podium.length === 0 ? (
              <EmptyState
                icon="🏆"
                title="No entries yet"
                description="Be the first to appear on this leaderboard."
              />
            ) : (
              rest.map((entry) => (
                <EntryRow
                  key={entry.rank}
                  entry={entry}
                  categoryId={activeId}
                  highlight={entry.isCurrentPlayer}
                />
              ))
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className={styles.stickyRow}>
        <EntryRow entry={stickyEntry} categoryId={activeId} highlight />
      </div>
    </div>
  );
};

export default LeaderboardPage;
