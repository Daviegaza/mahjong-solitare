import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { MobileHeader } from '@/components/navigation/MobileHeader';
import { EmptyState } from '@/components/common';
import { useProgressStore } from '@/stores/useProgressStore';
import { MODE_LABELS } from '@/data/mock/statistics';
import { formatNumber } from '@/utils/format';
import { formatTime } from '@/utils';
import type { GameMode } from '@/types';
import styles from './StatisticsPage.module.css';

/** How many recent games the score / completion charts show. */
const CHART_GAMES = 10;

// ─── Chart palette (validated against the dark card surface) ───────────────
// The four slots pass the CVD / normal-vision / contrast checks on the dark
// surface; the bright gold step is the brand accent (see data-viz notes).
const MODE_COLORS: Record<GameMode, string> = {
  classic: '#3ca88a',
  'quick-play': '#c9a84c',
  'daily-challenge': '#8f8f9a',
  'time-attack': '#2980b9',
  zen: '#e74c3c',
  'limited-shuffle': '#8f8f9a',
  memory: '#8f8f9a',
  adventure: '#8f8f9a',
};

/** Modes that appear in the pie, in a fixed order (color follows the entity). */
const PIE_MODE_ORDER: GameMode[] = ['classic', 'quick-play', 'time-attack', 'zen'];

const RING_CIRCUMFERENCE = 2 * Math.PI * 52;

/** Compact "8/2" label for a YYYY-MM-DD history key. */
function shortDateKey(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: 'numeric',
    day: 'numeric',
  });
}

interface LayoutStat {
  name: string;
  played: number;
  bestTimeMs: number;
  bestScore: number;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className={styles.sectionTitle}>{children}</h2>;
}

interface StatTileProps {
  label: string;
  value: string;
}

function StatTile({ label, value }: StatTileProps) {
  return (
    <div className={styles.statCell}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

/**
 * Detailed statistics — completion ring, overview tiles, score and
 * completion history charts, mode distribution, averages, achievement
 * summary and per-layout performance.
 */
export const StatisticsPage: React.FC = () => {
  const navigate = useNavigate();
  const stats = useProgressStore((state) => state.statistics);
  const matchHistory = useProgressStore((state) => state.matchHistory);

  const scoreHistory = useMemo(() => stats.scoreHistory.slice(-CHART_GAMES), [stats]);
  const completionHistory = useMemo(
    () => stats.completionHistory.slice(-CHART_GAMES),
    [stats],
  );

  const playedModes = useMemo(
    () =>
      PIE_MODE_ORDER.filter((mode) => stats.modeStats[mode].played > 0).map((mode) => ({
        mode,
        played: stats.modeStats[mode].played,
        cleared: stats.modeStats[mode].cleared,
      })),
    [stats],
  );
  const totalGames = playedModes.reduce((sum, entry) => sum + entry.played, 0);

  /** Conic-gradient for the donut with 2° surface gaps between slices. */
  const pieGradient = useMemo(() => {
    if (totalGames <= 0) return 'conic-gradient(#1d3027 0deg 360deg)';
    // Keep the total sweep at exactly 360°: reserve `gapDeg` between slices
    // and distribute the remainder proportionally, so no stop wraps around.
    const gapDeg = 2;
    const sweep = Math.max(0, 360 - (playedModes.length - 1) * gapDeg);
    const stops: string[] = [];
    let cursor = 0;
    playedModes.forEach((entry, index) => {
      const sliceDeg = (entry.played / totalGames) * sweep;
      const sliceEnd = cursor + sliceDeg;
      stops.push(`${MODE_COLORS[entry.mode]} ${cursor}deg ${sliceEnd}deg`);
      if (index < playedModes.length - 1) {
        stops.push(`#1d3027 ${sliceEnd}deg ${sliceEnd + gapDeg}deg`);
      }
      cursor = sliceEnd + gapDeg;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [playedModes, totalGames]);

  const maxScore = useMemo(
    () => Math.max(0, ...scoreHistory.map((entry) => entry.score)),
    [scoreHistory],
  );

  const layoutStats = useMemo(() => {
    const byName = new Map<string, LayoutStat>();
    for (const game of matchHistory) {
      const existing = byName.get(game.layoutName);
      if (existing) {
        existing.played += 1;
        existing.bestTimeMs = Math.min(existing.bestTimeMs, game.timeMs);
        existing.bestScore = Math.max(existing.bestScore, game.score);
      } else {
        byName.set(game.layoutName, {
          name: game.layoutName,
          played: 1,
          bestTimeMs: game.timeMs,
          bestScore: game.score,
        });
      }
    }
    return [...byName.values()].sort(
      (a, b) => b.played - a.played || a.name.localeCompare(b.name),
    );
  }, [matchHistory]);

  const rate = Math.min(100, Math.max(0, stats.completionRate));
  const ringOffset = RING_CIRCUMFERENCE * (1 - rate / 100);

  // New player with no recorded games yet — friendly empty state.
  if (stats.gamesPlayed === 0) {
    return (
      <div className={styles.page}>
        <MobileHeader
          title="Statistics"
          showBack
          backTo="/profile"
          rightAction={<span aria-hidden="true" />}
          dark
        />
        <div className={styles.content}>
          <EmptyState
            icon="📊"
            title="No statistics yet"
            description="Finish your first game and your scores, times and completion history will show up here."
            action={{ label: 'Play a Game', onClick: () => navigate('/lobby') }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <MobileHeader
        title="Statistics"
        showBack
        backTo="/profile"
        rightAction={<span aria-hidden="true" />}
        dark
      />

      <div className={styles.content}>
        {/* ── Completion rate ring ─────────────────────────── */}
        <section className={`${styles.card} ${styles.rateCard}`} aria-label="Completion rate">
          <div className={styles.rateRing}>
            <svg
              className={styles.rateRingSvg}
              viewBox="0 0 120 120"
              role="progressbar"
              aria-valuenow={rate}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Completion rate"
            >
              <defs>
                <linearGradient id="rateGradient" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#2d8a6e" />
                  <stop offset="100%" stopColor="#3ca88a" />
                </linearGradient>
              </defs>
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="rgba(255, 255, 255, 0.1)"
                strokeWidth="10"
              />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke="url(#rateGradient)"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <div className={styles.rateRingCenter}>
              <span className={styles.rateRingValue}>{rate}%</span>
              <span className={styles.rateRingLabel}>Cleared</span>
            </div>
          </div>
          <StatTile
            label="Games Played / Cleared"
            value={`${formatNumber(stats.gamesPlayed)} / ${formatNumber(stats.gamesCleared)}`}
          />
        </section>

        {/* ── Overview tiles ───────────────────────────────── */}
        <section className={styles.statsGrid} aria-label="Overview">
          <StatTile label="Games Played" value={formatNumber(stats.gamesPlayed)} />
          <StatTile label="Games Cleared" value={formatNumber(stats.gamesCleared)} />
          <StatTile label="Total Pairs Matched" value={formatNumber(stats.totalPairsMatched)} />
          <StatTile label="Average Time" value={formatTime(stats.averageCompletionTimeMs)} />
          <StatTile
            label="Best Time"
            value={stats.bestTimeMs !== null ? formatTime(stats.bestTimeMs) : '—'}
          />
          <StatTile label="Highest Combo" value={`${stats.highestCombo}x`} />
        </section>

        {/* ── Score history ────────────────────────────────── */}
        <section className={styles.card} aria-label="Score history chart">
          <h3 className={styles.chartTitle}>Score History</h3>
          <p className={styles.chartSubtitle}>Last 10 games</p>
          <div className={styles.bars} role="img" aria-label="Score of each of the last 10 games">
            {scoreHistory.map((entry, index) => {
              const heightPercent = maxScore > 0 ? (entry.score / maxScore) * 100 : 0;
              const isBest = entry.score === maxScore;
              return (
                <div key={`${entry.date}-${index}`} className={styles.barSlot}>
                  <div className={styles.barTrack}>
                    <div className={styles.bar} style={{ height: `${Math.max(6, heightPercent)}%` }} />
                    <div className={styles.barTooltip} role="tooltip">
                      {shortDateKey(entry.date)} · {formatNumber(entry.score)} pts
                    </div>
                    {isBest && (
                      <span
                        className={styles.barValue}
                        style={{ bottom: `calc(${heightPercent}% + 6px)` }}
                      >
                        {formatNumber(entry.score)}
                      </span>
                    )}
                  </div>
                  <span className={styles.barDate}>{shortDateKey(entry.date)}</span>
                </div>
              );
            })}
          </div>
          <table className="sr-only">
            <caption>Score history, last 10 games</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Score</th>
              </tr>
            </thead>
            <tbody>
              {scoreHistory.map((entry, index) => (
                <tr key={`${entry.date}-${index}`}>
                  <td>{entry.date}</td>
                  <td>{formatNumber(entry.score)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* ── Completion history ───────────────────────────── */}
        <section className={styles.card} aria-label="Completion history chart">
          <h3 className={styles.chartTitle}>Completion History</h3>
          <p className={styles.chartSubtitle}>Last 10 games</p>
          <div className={styles.dots} role="img" aria-label="Result of each of the last 10 games">
            {completionHistory.map((entry, index) => (
              <span
                key={`${entry.date}-${index}`}
                className={`${styles.dot} ${entry.cleared ? styles.dotWin : styles.dotLoss}`}
                title={`${shortDateKey(entry.date)}: ${entry.cleared ? 'cleared' : 'not cleared'}`}
                aria-hidden="true"
              >
                {entry.cleared ? '✓' : '✗'}
              </span>
            ))}
          </div>
          <div className={styles.dotLegend}>
            <span className={styles.dotLegendItem}>
              <span
                className={`${styles.dotLegendSwatch} ${styles.dotWin}`}
                aria-hidden="true"
              />
              ✓ Cleared
            </span>
            <span className={styles.dotLegendItem}>
              <span
                className={`${styles.dotLegendSwatch} ${styles.dotLoss}`}
                aria-hidden="true"
              />
              ✗ Not cleared
            </span>
          </div>
          <table className="sr-only">
            <caption>Completion history, last 10 games</caption>
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {completionHistory.map((entry, index) => (
                <tr key={`${entry.date}-${index}`}>
                  <td>{entry.date}</td>
                  <td>{entry.cleared ? 'Cleared' : 'Not cleared'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* ── Mode distribution ────────────────────────────── */}
        <section className={styles.card} aria-label="Mode distribution chart">
          <h3 className={styles.chartTitle}>Mode Distribution</h3>
          <p className={styles.chartSubtitle}>Games per mode</p>
          {totalGames === 0 ? (
            <p className={styles.chartSubtitle}>
              Play Classic, Quick Play, Time Attack or Zen games to see the distribution here.
            </p>
          ) : (
          <div className={styles.pieWrap}>
            <div className={styles.pie} style={{ background: pieGradient }} role="img">
              <span className={styles.pieCenter} aria-hidden="true">
                <span className={styles.pieCenterValue}>{formatNumber(totalGames)}</span>
                <span className={styles.pieCenterLabel}>games</span>
              </span>
            </div>
            <div className={styles.pieLegend}>
              {playedModes.map((entry) => {
                const percent = totalGames > 0 ? Math.round((entry.played / totalGames) * 100) : 0;
                return (
                  <div key={entry.mode} className={styles.pieLegendRow}>
                    <span
                      className={styles.pieSwatch}
                      style={{ background: MODE_COLORS[entry.mode] }}
                      aria-hidden="true"
                    />
                    <span className={styles.pieModeName}>{MODE_LABELS[entry.mode]}</span>
                    <span className={styles.pieModeCount}>
                      {formatNumber(entry.played)} played
                    </span>
                    <span className={styles.pieModePercent}>{percent}%</span>
                  </div>
                );
              })}
            </div>
          </div>
          )}
        </section>

        {/* ── Averages ─────────────────────────────────────── */}
        <section aria-label="Averages">
          <SectionTitle>Averages</SectionTitle>
          <div className={styles.statsGrid}>
            <StatTile label="Avg Hints / Game" value={stats.averageHintsUsed.toFixed(1)} />
            <StatTile label="Avg Shuffles / Game" value={stats.averageShufflesUsed.toFixed(1)} />
          </div>
        </section>

        {/* ── Achievements summary ─────────────────────────── */}
        <section aria-label="Achievements summary">
          <SectionTitle>Achievements Summary</SectionTitle>
          <div className={styles.statsGrid}>
            <StatTile label="No-Hint Wins" value={formatNumber(stats.noHintWins)} />
            <StatTile label="No-Shuffle Wins" value={formatNumber(stats.noShuffleWins)} />
            <StatTile
              label="Daily Challenges"
              value={formatNumber(stats.dailyChallengesCompleted)}
            />
          </div>
        </section>

        {/* ── Performance by layout ────────────────────────── */}
        <section className={styles.card} aria-label="Performance by layout">
          <h3 className={styles.chartTitle}>Performance by Layout</h3>
          <p className={styles.chartSubtitle}>Across all recorded games</p>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">Layout</th>
                <th scope="col">Played</th>
                <th scope="col">Best Time</th>
                <th scope="col">Best Score</th>
              </tr>
            </thead>
            <tbody>
              {layoutStats.map((row) => (
                <tr key={row.name}>
                  <td className={styles.layoutName}>{row.name}</td>
                  <td>{row.played}</td>
                  <td>{formatTime(row.bestTimeMs)}</td>
                  <td>{formatNumber(row.bestScore)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
};

export default StatisticsPage;
