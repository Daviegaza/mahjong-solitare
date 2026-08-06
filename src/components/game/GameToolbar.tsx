import React from 'react';
import {
  Flame,
  Flower2,
  Hourglass,
  Lightbulb,
  Pause,
  Shuffle,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Undo2,
} from 'lucide-react';
import { formatTime } from '@/utils';
import styles from './GameToolbar.module.css';

interface GameToolbarProps {
  score: number;
  elapsedMs: number;
  pairsRemaining: number;
  totalPairs: number;
  hintsRemaining: number;
  shufflesRemaining: number;
  canUndo: boolean;
  comboLabel: string;
  comboCount: number;
  comboMultiplier: number;
  comboTimeLeftPercent: number;
  pairsToBloom: number;
  bloomFilled: number;
  finalStretch: boolean;
  showCoach: boolean;
  /** Round time limit (ms). When > 0 the clock counts DOWN instead of up. */
  timeLimitMs?: number;
  /** Consecutive-win streak; >= 1 lights the flame badge. */
  winStreak?: number;
  /** Static presentation for the reduced-motion preference. */
  reducedMotion?: boolean;
  onPause: () => void;
  onHint: () => void;
  onShuffle: () => void;
  onUndo: () => void;
}

export const GameToolbar: React.FC<GameToolbarProps> = ({
  score,
  elapsedMs,
  pairsRemaining,
  totalPairs,
  hintsRemaining,
  shufflesRemaining,
  canUndo,
  comboLabel,
  comboCount,
  comboMultiplier,
  comboTimeLeftPercent,
  pairsToBloom,
  bloomFilled,
  finalStretch,
  showCoach,
  timeLimitMs = 0,
  winStreak = 0,
  reducedMotion = false,
  onPause,
  onHint,
  onShuffle,
  onUndo,
}) => {
  const hintDisplay = hintsRemaining >= 999 ? '\u221e' : String(Math.max(hintsRemaining, 0));
  const shuffleDisplay = shufflesRemaining >= 999 ? '\u221e' : String(Math.max(shufflesRemaining, 0));
  const clearedPercent = Math.round(((totalPairs - pairsRemaining) / Math.max(totalPairs, 1)) * 100);

  // \u2500\u2500\u2500 Clock: counts down in timed modes, up otherwise \u2500\u2500\u2500\u2500\u2500
  const countsDown = timeLimitMs > 0;
  const remainingMs = countsDown ? Math.max(0, timeLimitMs - elapsedMs) : 0;
  const remainingSeconds = Math.ceil(remainingMs / 1000);
  const timeUrgency = !countsDown
    ? ''
    : remainingSeconds <= 30
      ? 'danger'
      : remainingSeconds <= 60
        ? 'warn'
        : '';
  const timeClass = [
    styles.statCard,
    timeUrgency === 'warn' ? styles.timeWarn : '',
    timeUrgency === 'danger' ? styles.timeDanger : '',
    timeUrgency === 'danger' && !reducedMotion ? styles.timePulse : '',
  ]
    .filter(Boolean)
    .join(' ');
  const multiplierLabel = Number.isInteger(comboMultiplier)
    ? comboMultiplier.toFixed(0)
    : comboMultiplier.toFixed(1);

  const missionMode = showCoach ? 'coach' : comboCount > 1 ? 'flow' : 'bloom';

  return (
    <div className={styles.hud}>
      <div className={styles.topStack}>
        <div className={styles.topBar}>
          <div className={styles.progressCard}>
            <span className={styles.progressIcon}><Target size={18} /></span>
            <span className={styles.progressCopy}>
              <small>Garden run</small>
              <strong>{clearedPercent}% cleared</strong>
              <span className={styles.progressTrack}><span style={{ width: `${clearedPercent}%` }} /></span>
            </span>
          </div>

          <div className={styles.stats}>
            <div className={styles.statCard}>
              <Trophy size={16} />
              <span><small>Score</small><strong>{score.toLocaleString()}</strong></span>
            </div>
            <div
              className={timeClass}
              role={countsDown ? 'timer' : undefined}
              aria-live={timeUrgency === 'danger' ? 'assertive' : 'off'}
            >
              {countsDown ? <Hourglass size={16} /> : <Timer size={16} />}
              <span>
                <small>{countsDown ? 'Time left' : 'Time'}</small>
                <strong>{formatTime(countsDown ? remainingMs : elapsedMs)}</strong>
              </span>
            </div>
          </div>

          <div className={styles.topBarEnd}>
            {winStreak > 0 && (
              <span
                className={`${styles.streakBadge} ${reducedMotion ? styles.streakStatic : ''}`}
                title={`${winStreak} win streak`}
                aria-label={`Win streak: ${winStreak}`}
              >
                <Flame size={14} fill="currentColor" aria-hidden="true" />
                {winStreak}
              </span>
            )}
            <button className={styles.pauseButton} onClick={onPause} aria-label="Pause game">
              <Pause size={22} fill="currentColor" />
            </button>
          </div>
        </div>

        <div
          className={`${styles.missionStrip} ${missionMode === 'flow' ? styles.flowMission : ''}`}
          role={missionMode === 'flow' ? 'progressbar' : undefined}
          aria-label={missionMode === 'flow' ? `${comboCount} match flow chain` : 'Current objective'}
          aria-valuemin={missionMode === 'flow' ? 0 : undefined}
          aria-valuemax={missionMode === 'flow' ? 100 : undefined}
          aria-valuenow={missionMode === 'flow' ? Math.round(comboTimeLeftPercent) : undefined}
        >
          <span className={styles.missionIcon}>
            {missionMode === 'coach' && <Sparkles size={18} />}
            {missionMode === 'flow' && <Flame size={18} fill="currentColor" />}
            {missionMode === 'bloom' && <Flower2 size={18} />}
          </span>

          <span className={styles.missionCopy}>
            <small>
              {missionMode === 'coach'
                ? 'Quick start'
                : missionMode === 'flow'
                  ? comboLabel || 'Flow chain'
                  : finalStretch
                    ? 'Final stretch'
                    : 'Next milestone'}
            </small>
            <strong>
              {missionMode === 'coach'
                ? 'Tap a free tile, then find its matching twin'
                : missionMode === 'flow'
                  ? `Flow x${comboCount} · ${multiplierLabel}x score`
                  : finalStretch
                    ? 'Clear the last pairs'
                    : `${pairsToBloom} pairs to Lotus Bloom`}
            </strong>
          </span>

          <span className={styles.missionMeter} aria-hidden="true">
            {missionMode === 'flow' ? (
              <span className={styles.flowTrack}>
                <span style={{ width: `${comboTimeLeftPercent}%` }} />
              </span>
            ) : missionMode === 'bloom' ? (
              <span className={styles.bloomTrack}>
                {Array.from({ length: 5 }, (_, index) => (
                  <span key={index} className={index < bloomFilled ? styles.bloomFilled : ''} />
                ))}
              </span>
            ) : (
              <span className={styles.coachHint}>Free tiles glow softly</span>
            )}
          </span>

          <span className={styles.remainingCount}>
            {pairsRemaining}
            <small>left</small>
          </span>
        </div>
      </div>

      <div className={styles.actionDock} role="group" aria-label="Game actions">
        <button className={styles.actionButton} onClick={onHint} disabled={hintsRemaining <= 0} aria-label={`Hint (${hintDisplay} remaining)`}>
          <span className={styles.actionIcon}><Lightbulb size={23} /></span>
          <strong>Hint</strong>
          <span className={styles.actionBadge}>{hintDisplay}</span>
        </button>
        <button className={styles.actionButton} onClick={onShuffle} disabled={shufflesRemaining <= 0} aria-label={`Shuffle (${shuffleDisplay} remaining)`}>
          <span className={styles.actionIcon}><Shuffle size={23} /></span>
          <strong>Shuffle</strong>
          <span className={styles.actionBadge}>{shuffleDisplay}</span>
        </button>
        <button className={styles.actionButton} onClick={onUndo} disabled={!canUndo} aria-label="Undo last match">
          <span className={styles.actionIcon}><Undo2 size={23} /></span>
          <strong>Undo</strong>
        </button>
      </div>
    </div>
  );
};
