import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BarChart3, ChevronRight, Settings, Share2, Trophy } from 'lucide-react';
import { CurrencyBadge, EmptyState, IconButton, LevelProgress, PrimaryButton, useToast } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';
import { useProgressStore } from '@/stores/useProgressStore';
import { defaultAvatars, defaultCountries } from '@/data/mock/player';
import { MODE_LABELS } from '@/data/mock/statistics';
import { getThemeById } from '@/data/themes';
import { getTileSetById } from '@/data/tiles';
import { getLayoutMeta } from '@/data/layouts';
import { formatNumber } from '@/utils/format';
import { formatTime } from '@/utils';
import styles from './ProfilePage.module.css';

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

function countryName(code: string): string {
  return defaultCountries.find((country) => country.code === code)?.name ?? code;
}

/** Compact "Aug 2" label for a YYYY-MM-DD history key. */
function shortDateKey(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className={styles.sectionTitle}>{children}</h2>;
}

/**
 * Player profile — avatar, level, stats, equipment, currencies, recent games
 * and shortcuts to statistics, achievements and settings.
 */
export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const player = usePlayerStore((state) => state.player);
  const matchHistory = useProgressStore((state) => state.matchHistory);

  const [showAllHistory, setShowAllHistory] = useState(false);

  // Deep-link guard: the profile needs a player profile.
  useEffect(() => {
    if (!player) navigate('/profile-setup', { replace: true });
  }, [player, navigate]);

  // The store keeps the history newest-first; sort defensively by date.
  const sortedHistory = useMemo(
    () => [...matchHistory].sort((a, b) => b.date.localeCompare(a.date)),
    [matchHistory],
  );
  const visibleHistory = showAllHistory ? sortedHistory : sortedHistory.slice(0, 5);

  const handleShare = async () => {
    if (!player) return;
    const text = `I'm level ${player.level} in Mahjong Solitaire — ${formatNumber(
      player.boardsCleared,
    )} boards cleared and counting! 🀄`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'Mahjong Solitaire', text });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      }
      toast.success('Profile summary copied to clipboard');
    } catch {
      // Share sheet dismissed — nothing to do.
    }
  };

  if (!player) return null;

  const theme = getThemeById(player.equippedThemeId);
  const tileSet = getTileSetById(player.equippedTileSetId);

  const completionRate =
    player.boardsPlayed > 0 ? Math.round((player.boardsCleared / player.boardsPlayed) * 100) : 0;

  const stats: { label: string; value: string }[] = [
    { label: 'Boards Played', value: formatNumber(player.boardsPlayed) },
    { label: 'Boards Cleared', value: formatNumber(player.boardsCleared) },
    { label: 'Completion Rate', value: `${completionRate}%` },
    { label: 'Best Time', value: player.bestTime !== null ? formatTime(player.bestTime) : '—' },
    { label: 'Highest Score', value: formatNumber(player.highestScore) },
    { label: 'Highest Combo', value: `${player.highestCombo}x` },
    { label: 'Win Streak', value: formatNumber(player.winStreak) },
    { label: 'Best Win Streak', value: formatNumber(player.bestWinStreak) },
    {
      label: 'Favorite Layout',
      value: player.favoriteLayout ? getLayoutMeta(player.favoriteLayout).name : '—',
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header} role="banner">
        <IconButton
          icon={<ArrowLeft size={20} />}
          label="Go back"
          variant="ghost"
          size="sm"
          onClick={() => navigate('/lobby')}
        />
        <h1 className={styles.headerTitle}>Profile</h1>
        <div className={styles.headerActions}>
          <IconButton
            icon={<Share2 size={20} />}
            label="Share profile"
            variant="ghost"
            size="sm"
            onClick={handleShare}
          />
          <IconButton
            icon={<Settings size={20} />}
            label="Settings"
            variant="ghost"
            size="sm"
            onClick={() => navigate('/settings')}
          />
        </div>
      </header>

      <div className={styles.content}>
        {/* ── Profile card ─────────────────────────────────── */}
        <section className={`${styles.card} ${styles.profileCard}`} aria-label="Player profile">
          <div className={styles.avatar} role="img" aria-label={`${player.name}'s avatar`}>
            <span aria-hidden="true">{avatarEmoji(player.avatarId)}</span>
          </div>
          <h2 className={styles.playerName}>{player.name}</h2>
          <div className={styles.countryRow} aria-label="Country">
            <span aria-hidden="true">{countryFlag(player.country)}</span>
            <span>{countryName(player.country)}</span>
          </div>
          <div className={styles.xpWrap}>
            <LevelProgress level={player.level} currentXp={player.xp} />
          </div>
        </section>

        {/* ── Stats grid ───────────────────────────────────── */}
        <section aria-label="Statistics overview">
          <SectionTitle>Statistics</SectionTitle>
          <div className={styles.statsGrid}>
            {stats.map((stat) => (
              <div key={stat.label} className={styles.statCell}>
                <span className={styles.statValue}>{stat.value}</span>
                <span className={styles.statLabel}>{stat.label}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Equipment ────────────────────────────────────── */}
        <section aria-label="Equipment">
          <SectionTitle>Equipment</SectionTitle>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <button
              type="button"
              className={styles.equipRow}
              onClick={() => navigate('/themes')}
            >
              <span
                className={styles.swatch}
                style={{
                  background: theme
                    ? `linear-gradient(135deg, ${theme.previewColor} 0%, rgba(0, 0, 0, 0.35) 130%)`
                    : 'linear-gradient(135deg, var(--color-jade), var(--color-jade-dark))',
                }}
                aria-hidden="true"
              />
              <span className={styles.equipInfo}>
                <span className={styles.equipName}>{theme?.name ?? 'Classic'}</span>
                <span className={styles.equipHint}>Equipped theme · Tap to shop</span>
              </span>
              <ChevronRight size={18} className={styles.chevron} aria-hidden="true" />
            </button>

            <button
              type="button"
              className={styles.equipRow}
              onClick={() => navigate('/tile-sets')}
            >
              <span
                className={`${styles.tilePreview} ${tileSet?.largePrint ? styles.tilePreviewLarge : ''} ${tileSet?.highContrast ? styles.tilePreviewContrast : ''}`}
                aria-hidden="true"
              >
                🀄
              </span>
              <span className={styles.equipInfo}>
                <span className={styles.equipName}>{tileSet?.name ?? 'Classic Ivory'}</span>
                <span className={styles.equipHint}>Equipped tile set · Tap to shop</span>
              </span>
              <ChevronRight size={18} className={styles.chevron} aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* ── Currency ─────────────────────────────────────── */}
        <section aria-label="Currencies">
          <SectionTitle>Currency</SectionTitle>
          <div className={styles.currencyGrid}>
            <div className={styles.currencyCell}>
              <CurrencyBadge type="coins" amount={player.coins} />
            </div>
            <div className={styles.currencyCell}>
              <CurrencyBadge type="gems" amount={player.gems} />
            </div>
            <div className={styles.currencyCell}>
              <CurrencyBadge type="hint-tokens" amount={player.hintTokens} />
            </div>
            <div className={styles.currencyCell}>
              <CurrencyBadge type="shuffle-tokens" amount={player.shuffleTokens} />
            </div>
          </div>
        </section>

        {/* ── Recent games ─────────────────────────────────── */}
        <section aria-label="Recent games">
          <SectionTitle>Recent Games</SectionTitle>
          <div className={styles.recentCard}>
            {sortedHistory.length === 0 && (
              <EmptyState
                icon="🀄"
                title="No games yet"
                description="Your finished games will appear here. Time to match your first pair!"
                action={{ label: 'Play Now', onClick: () => navigate('/lobby') }}
              />
            )}
            {visibleHistory.map((game, index) => (
              <div key={`${game.date}-${index}`} className={styles.recentRow}>
                <span className={styles.recentDate}>{shortDateKey(game.date)}</span>
                <span className={styles.modeChip}>{MODE_LABELS[game.mode]}</span>
                <span className={styles.recentLayout}>{game.layoutName}</span>
                <span className={styles.recentScore}>{formatNumber(game.score)}</span>
                <span className={styles.recentTime}>{formatTime(game.timeMs)}</span>
                <span
                  className={game.cleared ? styles.resultWin : styles.resultLoss}
                  role="img"
                  aria-label={game.cleared ? 'Board cleared' : 'Board not cleared'}
                >
                  {game.cleared ? '✓' : '✗'}
                </span>
              </div>
            ))}
            {sortedHistory.length > 5 && (
              <button
                type="button"
                className={styles.seeAllButton}
                onClick={() => setShowAllHistory((value) => !value)}
                aria-expanded={showAllHistory}
              >
                {showAllHistory ? 'Show less' : `See full match history (${sortedHistory.length})`}
                <ChevronRight
                  size={16}
                  className={showAllHistory ? styles.chevronUp : undefined}
                  aria-hidden="true"
                />
              </button>
            )}
          </div>
        </section>

        {/* ── Actions ──────────────────────────────────────── */}
        <section className={styles.actions} aria-label="Shortcuts">
          <PrimaryButton
            variant="primary"
            fullWidth
            leftIcon={<BarChart3 size={18} />}
            onClick={() => navigate('/statistics')}
          >
            View Statistics
          </PrimaryButton>
          <PrimaryButton
            variant="secondary"
            fullWidth
            leftIcon={<Trophy size={18} />}
            onClick={() => navigate('/achievements')}
          >
            Achievements
          </PrimaryButton>
          <PrimaryButton
            variant="secondary"
            fullWidth
            leftIcon={<Settings size={18} />}
            onClick={() => navigate('/settings')}
          >
            Settings
          </PrimaryButton>
        </section>
      </div>
    </div>
  );
};

export default ProfilePage;
