import React from 'react';
import { MobileHeader } from '@/components/navigation/MobileHeader';
import { SCORING } from '@/constants';
import styles from './HowToPlayPage.module.css';

const FAST_MATCH_BONUSES = SCORING.FAST_MATCH_THRESHOLDS.map(
  (threshold) => `+${threshold.bonus} within ${threshold.maxTimeMs / 1000}s`,
).join(', ');

const MAX_COMBO_MULTIPLIER = SCORING.COMBO_MULTIPLIERS[SCORING.COMBO_MULTIPLIERS.length - 1];

const MODES: { icon: string; name: string; description: string }[] = [
  {
    icon: '🏯',
    name: 'Classic',
    description: 'The timeless original — match every pair on a classic board at your own pace.',
  },
  {
    icon: '⚡',
    name: 'Quick Play',
    description: 'Small boards for fast, casual rounds. Great for a few minutes of play.',
  },
  {
    icon: '📅',
    name: 'Daily Challenge',
    description: 'A new layout and set of objectives every day. One attempt to earn the reward.',
  },
  {
    icon: '⏱️',
    name: 'Time Attack',
    description: 'Clear the board before the clock runs out — speed bonuses reward fast play.',
  },
  {
    icon: '🧘',
    name: 'Zen',
    description: 'No timer, no pressure. Unlimited hints and shuffles for a calm session.',
  },
  {
    icon: '🔀',
    name: 'Limited Shuffle',
    description: 'Only a handful of shuffles available — choose every one carefully.',
  },
  {
    icon: '🧠',
    name: 'Memory',
    description: 'Tile symbols are hidden after a quick glance. Match from memory!',
  },
  {
    icon: '🗺️',
    name: 'Adventure',
    description: 'Journey through themed regions, clearing layouts to unlock the next stage.',
  },
];

const TIPS: { icon: string; text: React.ReactNode }[] = [
  {
    icon: '🧭',
    text: (
      <>
        <span className={styles.keyTerm}>Plan ahead</span> — some moves are better than others.
        Look two or three matches deep before committing.
      </>
    ),
  },
  {
    icon: '⛰️',
    text: (
      <>
        Try to <span className={styles.keyTerm}>free up tiles that block many others</span> —
        they are the key to keeping the board alive.
      </>
    ),
  },
  {
    icon: '💡',
    text: (
      <>
        Use hints <span className={styles.keyTermGold}>strategically</span>, not immediately. Save
        them for a board that is truly stuck.
      </>
    ),
  },
  {
    icon: '🌸',
    text: (
      <>
        Matched <span className={styles.keyTerm}>flowers and seasons</span> give bonus points —
        grab them early.
      </>
    ),
  },
];

function Section({
  icon,
  title,
  children,
}: {
  icon: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>
        <span className={styles.sectionIcon} aria-hidden="true">
          {icon}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Tile({ symbol, className }: { symbol: string; className?: string }) {
  return (
    <span className={`${styles.tile} ${className ?? ''}`} aria-hidden="true">
      {symbol}
    </span>
  );
}

/**
 * Interactive how-to-play guide — rules, free-tile diagrams, matching rules,
 * controls, modes, scoring and tips.
 */
export const HowToPlayPage: React.FC = () => {
  return (
    <div className={styles.page}>
      <MobileHeader title="How to Play" showBack rightAction={<span aria-hidden="true" />} dark />

      <div className={styles.content}>
        {/* ── Basics ───────────────────────────────────────── */}
        <Section icon="🎮" title="Basics">
          <p className={styles.bodyText}>
            <span className={styles.keyTerm}>Match pairs of identical free tiles</span> to clear
            the board. Clear every pair to win the game.
          </p>
          <div className={styles.matchDiagram}>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <Tile symbol="🀄" />
              <span className={styles.matchEqual} aria-hidden="true">
                =
              </span>
              <Tile symbol="🀄" />
              <span className={styles.matchConnector} aria-hidden="true" />
            </div>
          </div>
          <p className={styles.bodyText}>
            Two tiles of the <span className={styles.keyTermGold}>same kind</span> always match —
            here, Red Dragon with Red Dragon.
          </p>
        </Section>

        {/* ── Free tiles ───────────────────────────────────── */}
        <Section icon="🔓" title="Free Tiles">
          <p className={styles.bodyText}>
            A tile is free when <span className={styles.keyTerm}>no tile covers it</span> and{' '}
            <span className={styles.keyTerm}>at least one side (left or right) is open</span>.
            Only free tiles can be selected.
          </p>

          <div className={styles.diagram}>
            <div className={styles.board}>
              <div className={styles.boardRow}>
                <Tile symbol="🀐" />
                <Tile symbol="🀑" />
                <Tile symbol="🀒" />
              </div>
              <Tile symbol="🀓" className={styles.coverTile} />
            </div>
            <div className={styles.tags}>
              <span className={`${styles.tag} ${styles.tagFree}`}>
                <span aria-hidden="true">✓</span> Free — left side open
              </span>
              <span className={`${styles.tag} ${styles.tagBlocked}`}>
                <span aria-hidden="true">✗</span> Blocked — covered
              </span>
              <span className={`${styles.tag} ${styles.tagFree}`}>
                <span aria-hidden="true">✓</span> Free — right side open
              </span>
            </div>
          </div>

          <div className={styles.diagram}>
            <div className={styles.board}>
              <div className={styles.boardRow}>
                <Tile symbol="🀙" />
                <Tile symbol="🀚" />
                <Tile symbol="🀛" />
              </div>
            </div>
            <div className={styles.tags}>
              <span className={`${styles.tag} ${styles.tagFree}`}>
                <span aria-hidden="true">✓</span> Free — left side open
              </span>
              <span className={`${styles.tag} ${styles.tagBlocked}`}>
                <span aria-hidden="true">✗</span> Blocked — tiles on both sides
              </span>
              <span className={`${styles.tag} ${styles.tagFree}`}>
                <span aria-hidden="true">✓</span> Free — right side open
              </span>
            </div>
          </div>
        </Section>

        {/* ── Matching rules ───────────────────────────────── */}
        <Section icon="🀄" title="Matching Rules">
          <p className={styles.bodyText}>
            Tiles must be <span className={styles.keyTerm}>identical in suit and value</span> to
            match — for example, 3 of Bamboo with 3 of Bamboo.
          </p>
          <div className={styles.ruleRow}>
            <div className={styles.ruleTiles}>
              <Tile symbol="🀒" />
              <span className={styles.ruleEquals} aria-hidden="true">
                =
              </span>
              <Tile symbol="🀒" />
            </div>
            <p className={styles.ruleText}>
              Suited tiles — <span className={styles.keyTerm}>same suit, same value</span>.
            </p>
          </div>
          <div className={styles.ruleRow}>
            <div className={styles.ruleTiles}>
              <Tile symbol="🀀" />
              <span className={styles.ruleEquals} aria-hidden="true">
                =
              </span>
              <Tile symbol="🀀" />
            </div>
            <p className={styles.ruleText}>
              Wind tiles — <span className={styles.keyTerm}>same wind</span> (East with East, and
              so on).
            </p>
          </div>
          <div className={styles.ruleRow}>
            <div className={styles.ruleTiles}>
              <Tile symbol="🀄" />
              <span className={styles.ruleEquals} aria-hidden="true">
                =
              </span>
              <Tile symbol="🀄" />
            </div>
            <p className={styles.ruleText}>
              Dragon tiles — <span className={styles.keyTerm}>same dragon</span> (Red, Green or
              White).
            </p>
          </div>
          <div className={styles.ruleRow}>
            <div className={styles.ruleTiles}>
              <Tile symbol="🀢" />
              <span className={styles.ruleEquals} aria-hidden="true">
                =
              </span>
              <Tile symbol="🀥" />
            </div>
            <p className={styles.ruleText}>
              <span className={styles.keyTerm}>Any flower matches any flower</span> 🌸
            </p>
          </div>
          <div className={styles.ruleRow}>
            <div className={styles.ruleTiles}>
              <Tile symbol="🀦" />
              <span className={styles.ruleEquals} aria-hidden="true">
                =
              </span>
              <Tile symbol="🀩" />
            </div>
            <p className={styles.ruleText}>
              <span className={styles.keyTerm}>Any season matches any season</span> 🍂
            </p>
          </div>
        </Section>

        {/* ── Game controls ────────────────────────────────── */}
        <Section icon="🕹️" title="Game Controls">
          <div className={styles.controlRow}>
            <span className={styles.controlIcon} aria-hidden="true">
              👆
            </span>
            <p className={styles.controlText}>
              Tap a <span className={styles.keyTerm}>free tile</span> to select it.
            </p>
          </div>
          <div className={styles.controlRow}>
            <span className={styles.controlIcon} aria-hidden="true">
              👆
            </span>
            <p className={styles.controlText}>
              Tap a <span className={styles.keyTerm}>matching free tile</span> to remove the pair.
            </p>
          </div>
          <div className={styles.controlRow}>
            <span className={styles.controlIcon} aria-hidden="true">
              💡
            </span>
            <p className={styles.controlText}>
              Use <span className={styles.keyTermGold}>Hint</span> to reveal a match — costs 1 hint
              token.
            </p>
          </div>
          <div className={styles.controlRow}>
            <span className={styles.controlIcon} aria-hidden="true">
              🔀
            </span>
            <p className={styles.controlText}>
              Use <span className={styles.keyTermGold}>Shuffle</span> to rearrange the remaining
              tiles when no moves are left.
            </p>
          </div>
          <div className={styles.controlRow}>
            <span className={styles.controlIcon} aria-hidden="true">
              ↩️
            </span>
            <p className={styles.controlText}>
              Use <span className={styles.keyTermGold}>Undo</span> to reverse your last move.
            </p>
          </div>
        </Section>

        {/* ── Modes ────────────────────────────────────────── */}
        <Section icon="🎯" title="Modes">
          {MODES.map((mode) => (
            <div key={mode.name} className={styles.modeRow}>
              <span className={styles.modeIcon} aria-hidden="true">
                {mode.icon}
              </span>
              <div>
                <span className={styles.modeName}>{mode.name}</span>
                <span className={styles.modeDescription}>{mode.description}</span>
              </div>
            </div>
          ))}
        </Section>

        {/* ── Scoring ───────────────────────────────────────── */}
        <Section icon="⭐" title="Scoring">
          <div className={styles.scoreRow}>
            <span className={styles.scoreBadge}>
              {SCORING.BASE_PAIR_SCORE} pts
            </span>
            <p className={styles.scoreText}>
              <span className={styles.keyTerm}>Base points per pair</span> — every matched pair
              earns {SCORING.BASE_PAIR_SCORE} points before bonuses.
            </p>
          </div>
          <div className={styles.scoreRow}>
            <span className={styles.scoreBadge}>+{SCORING.FLOWER_BONUS}</span>
            <p className={styles.scoreText}>
              <span className={styles.keyTerm}>Bonus tiles</span> — flowers and seasons each add{' '}
              {SCORING.FLOWER_BONUS} bonus points per pair.
            </p>
          </div>
          <div className={styles.scoreRow}>
            <span className={styles.scoreBadge}>Speed</span>
            <p className={styles.scoreText}>
              <span className={styles.keyTerm}>Fast-match bonuses</span> — {FAST_MATCH_BONUSES} of
              the previous match.
            </p>
          </div>
          <div className={styles.scoreRow}>
            <span className={styles.scoreBadge}>×{MAX_COMBO_MULTIPLIER}</span>
            <p className={styles.scoreText}>
              <span className={styles.keyTerm}>Combo bonuses</span> — quick consecutive matches
              build a combo multiplier up to ×{MAX_COMBO_MULTIPLIER}.
            </p>
          </div>
          <div className={styles.scoreRow}>
            <span className={styles.scoreBadge}>+{SCORING.COMPLETION_BONUS}</span>
            <p className={styles.scoreText}>
              <span className={styles.keyTerm}>Completion bonuses</span> — clearing the board earns{' '}
              {SCORING.COMPLETION_BONUS} points, plus {SCORING.NO_HINT_BONUS} for a no-hint clear
              and {SCORING.NO_SHUFFLE_BONUS} for a no-shuffle clear.
            </p>
          </div>
          <div className={styles.scoreRow}>
            <span className={styles.scoreBadge}>×1–×5</span>
            <p className={styles.scoreText}>
              <span className={styles.keyTerm}>Difficulty multiplier</span> — harder layouts
              multiply the final score from ×1 (Beginner) up to ×5 (Master).
            </p>
          </div>
        </Section>

        {/* ── Tips ─────────────────────────────────────────── */}
        <Section icon="💡" title="Tips">
          {TIPS.map((tip) => (
            <div key={tip.icon} className={styles.controlRow}>
              <span className={styles.controlIcon} aria-hidden="true">
                {tip.icon}
              </span>
              <p className={styles.controlText}>{tip.text}</p>
            </div>
          ))}
        </Section>
      </div>
    </div>
  );
};

export default HowToPlayPage;
