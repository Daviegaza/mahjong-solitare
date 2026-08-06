import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, ChevronRight, Lock, Map as MapIcon, Star, Trophy } from 'lucide-react';
import { IconButton, PrimaryButton, useToast } from '@/components/common';
import { useAdventureStore } from '@/stores/useAdventureStore';
import { usePlayerStore } from '@/stores/playerStore';
import { getLayoutMeta } from '@/data/layouts';
import { saveData } from '@/engine/persistence';
import type { AdventureLevel, Reward } from '@/types';
import styles from './AdventurePage.module.css';

/** localStorage key consumed by the results screen after a game. */
const ACTIVE_ADVENTURE_KEY = 'mahjong-solitaire:active-adventure';

const listVariants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

/** Human-readable summary of a reward object. */
function rewardSummary(reward: Reward): string {
  const parts: string[] = [];
  if (reward.coins) parts.push(`${reward.coins} coins`);
  if (reward.gems) parts.push(`${reward.gems} gems`);
  if (reward.xp) parts.push(`${reward.xp} XP`);
  if (reward.hintTokens) parts.push(`${reward.hintTokens} hint token${reward.hintTokens === 1 ? '' : 's'}`);
  if (reward.shuffleTokens) parts.push(`${reward.shuffleTokens} shuffle token${reward.shuffleTokens === 1 ? '' : 's'}`);
  if (reward.stars) parts.push(`${reward.stars} stars`);
  if (reward.title) parts.push(`Title: ${reward.title}`);
  if (reward.avatarId) parts.push(`Avatar: ${reward.avatarId}`);
  return parts.length > 0 ? parts.join(', ') : 'a mystery';
}

function Stars({ count }: { count: number }) {
  return (
    <span role="img" aria-label={`${count} of 3 stars`} className={styles.stars}>
      {[0, 1, 2].map((index) => (
        <span key={index} aria-hidden="true" className={index < count ? undefined : styles.starDim}>
          ★
        </span>
      ))}
    </span>
  );
}

function LevelNode({
  level,
  onPlay,
}: {
  level: AdventureLevel;
  onPlay: (level: AdventureLevel) => void;
}) {
  const isBoss = level.isBoss;
  const buttonClass = [
    'glass-panel',
    'press-scale',
    styles.levelButton,
    level.completed ? styles.levelCompleted : '',
    !level.completed && isBoss ? styles.levelBoss : '',
    level.unlocked ? '' : styles.levelLocked,
  ]
    .filter(Boolean)
    .join(' ');

  const medallionClass = [
    styles.medallion,
    level.completed ? styles.medallionCompleted : '',
    !level.completed && isBoss ? styles.medallionBoss : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <motion.li variants={itemVariants} className={styles.levelItem}>
      {/* Connecting line */}
      <span
        aria-hidden="true"
        className={`${styles.connector} ${level.completed ? styles.connectorDone : ''}`}
      />
      <button
        type="button"
        onClick={() => onPlay(level)}
        disabled={!level.unlocked}
        aria-label={
          level.unlocked
            ? `Play ${level.name}`
            : `${level.name}, locked — ${level.lockedMessage ?? 'complete the previous level'}`
        }
        className={buttonClass}
      >
        <span className={medallionClass} aria-hidden="true">
          {level.completed ? '✓' : level.isBoss ? '👑' : level.index}
        </span>
        <span className={styles.levelBody}>
          <span className={styles.levelName}>{level.name}</span>
          <span className={styles.levelMeta}>
            {level.unlocked
              ? `${getLayoutMeta(level.layoutId).name} · ${level.objectives.length} objective${level.objectives.length === 1 ? '' : 's'}`
              : (level.lockedMessage ?? 'Locked')}
          </span>
        </span>
        {level.completed ? (
          <Stars count={level.stars} />
        ) : level.unlocked ? (
          <ChevronRight size={18} color="var(--color-gold-light)" aria-hidden="true" />
        ) : (
          <Lock size={16} color="rgba(245, 240, 232, 0.4)" aria-hidden="true" />
        )}
      </button>
    </motion.li>
  );
}

/**
 * Adventure map — region tabs on top, a vertical path of level nodes below.
 * Completed levels show stars, boss levels are marked with a crown, and
 * fully completed regions unlock a reward chest.
 */
export const AdventurePage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const player = usePlayerStore((state) => state.player);
  const { regions, claimRegionChest } = useAdventureStore();

  const [activeRegionId, setActiveRegionId] = useState<string>(() => regions[0]?.id ?? '');

  useEffect(() => {
    if (!player) navigate('/profile-setup', { replace: true });
  }, [player, navigate]);

  const activeRegion = useMemo(
    () => regions.find((region) => region.id === activeRegionId) ?? regions[0],
    [regions, activeRegionId],
  );

  const unlockedLevels = useMemo(
    () => (activeRegion ? activeRegion.levels.filter((level) => level.unlocked).length : 0),
    [activeRegion],
  );

  if (!player) return null;
  if (!activeRegion) {
    return (
      <div className={`page-container ${styles.page}`}>
        <div className="page-content">
          <p className={styles.emptyText}>No adventure regions available.</p>
        </div>
      </div>
    );
  }

  const handlePlayLevel = (level: AdventureLevel) => {
    if (!level.unlocked) {
      toast.info(level.lockedMessage ?? 'Complete the previous level to unlock this one.');
      return;
    }
    // Sidecar the results screen reads to record the completion.
    saveData(ACTIVE_ADVENTURE_KEY, { regionId: activeRegion.id, levelId: level.id });
    navigate(`/game?mode=adventure&layout=${level.layoutId}`);
  };

  const handleClaimChest = () => {
    const reward = claimRegionChest(activeRegion.id);
    if (reward) {
      toast.success(`Chest opened! You received ${rewardSummary(reward)}.`);
    } else {
      toast.info('This chest is already opened.');
    }
  };

  const chest = activeRegion.rewardChest;
  const chestAvailable = activeRegion.completed && chest !== null && !chest.claimed;

  return (
    <div className={`page-container ${styles.page}`}>
      <div className="page-content">
        <motion.div className={styles.stack} variants={listVariants} initial="hidden" animate="show">
          <motion.header className={styles.header} variants={itemVariants}>
            <IconButton
              icon={<ArrowLeft size={20} />}
              label="Go back"
              variant="ghost"
              onClick={() => navigate('/modes')}
            />
            <div className={styles.headerText}>
              <h1 className="page-title">Adventure</h1>
              <p className="page-subtitle">
                {regions.filter((region) => region.completed).length} of {regions.length} regions completed
              </p>
            </div>
          </motion.header>

          {/* ── Region tabs ──────────────────────────────────── */}
          <motion.div
            className="scrollable-row"
            role="tablist"
            aria-label="Adventure regions"
            variants={itemVariants}
          >
            {regions.map((region) => {
              const active = region.id === activeRegion.id;
              return (
                <button
                  key={region.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveRegionId(region.id)}
                  disabled={!region.unlocked}
                  className={`press-scale ${styles.regionTab} ${active ? styles.regionTabActive : ''} ${
                    region.unlocked ? '' : styles.regionTabLocked
                  }`}
                  style={{ '--region-accent': region.color } as React.CSSProperties}
                >
                  <span aria-hidden="true">{region.icon}</span>
                  <span className={styles.tabLabel}>{region.name}</span>
                  {region.completed && (
                    <span aria-hidden="true" className={styles.tabStar}>
                      ★
                    </span>
                  )}
                  {!region.unlocked && <Lock size={12} aria-hidden="true" />}
                </button>
              );
            })}
          </motion.div>

          {/* ── Region summary ───────────────────────────────── */}
          <motion.section
            className={`glass-panel ${styles.regionSummary}`}
            style={{ '--region-accent': activeRegion.color } as React.CSSProperties}
            aria-label={`${activeRegion.name} summary`}
            variants={itemVariants}
          >
            <div className={styles.summaryRow}>
              <div className={styles.regionIcon} aria-hidden="true">
                {activeRegion.icon}
              </div>
              <div className={styles.summaryText}>
                <h2 className={styles.regionName}>{activeRegion.name}</h2>
                <p className={styles.regionMeta}>
                  {unlockedLevels} of {activeRegion.levels.length} levels unlocked
                </p>
              </div>
              <div className={styles.summaryStars}>
                <p className={styles.starCount}>
                  ★ {activeRegion.starsEarned}/{activeRegion.totalStars}
                </p>
                <p className={styles.starState}>
                  {activeRegion.completed ? 'Completed' : 'In progress'}
                </p>
              </div>
            </div>
            <p className={styles.regionDesc}>{activeRegion.description}</p>

            <div className={`progress-bar ${styles.summaryTrack}`}>
              <div
                className="progress-bar-fill gold"
                style={{
                  width: `${Math.min(100, (activeRegion.starsEarned / Math.max(1, activeRegion.totalStars)) * 100)}%`,
                }}
              />
            </div>

            {/* ── Reward chest ───────────────────────────────── */}
            {chest && (
              <div className={`${styles.chest} ${chest.claimed ? styles.chestClaimed : ''}`}>
                <span className={styles.chestIcon} aria-hidden="true">
                  {chest.claimed ? '📦' : '🎁'}
                </span>
                <div className={styles.chestBody}>
                  <p className={styles.chestName}>{chest.name}</p>
                  <p className={styles.chestHint}>
                    {chest.claimed ? 'Opened' : chest.unlockCondition}
                  </p>
                </div>
                {chestAvailable && (
                  <PrimaryButton variant="gold" size="sm" onClick={handleClaimChest}>
                    Open
                  </PrimaryButton>
                )}
              </div>
            )}
          </motion.section>

          {/* ── Level path ───────────────────────────────────── */}
          <motion.ul className={styles.levelList} variants={listVariants}>
            {activeRegion.levels.map((level) => (
              <LevelNode key={level.id} level={level} onPlay={handlePlayLevel} />
            ))}
          </motion.ul>

          {/* ── Overall progress ─────────────────────────────── */}
          <motion.div className={`glass-panel ${styles.quietRow}`} variants={itemVariants}>
            <Trophy size={18} color="var(--color-gold)" aria-hidden="true" />
            <span className={styles.quietLabel}>Total stars across all regions</span>
            <Star size={15} color="var(--color-gold)" aria-hidden="true" />
            <span className={styles.quietValue}>
              {regions.reduce((sum, region) => sum + region.starsEarned, 0)}/
              {regions.reduce((sum, region) => sum + region.totalStars, 0)}
            </span>
          </motion.div>

          <motion.div className={styles.tipRow} variants={itemVariants}>
            <MapIcon size={16} color="var(--color-gold-light)" aria-hidden="true" />
            <p className={styles.tipText}>
              Completing a level with a high score and fast time earns up to 3 stars.
            </p>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
};

export default AdventurePage;
