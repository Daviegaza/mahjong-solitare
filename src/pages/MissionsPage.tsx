import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Check, Gift } from 'lucide-react';
import { EmptyState } from '@/components/common';
import { useProgressStore } from '@/stores/useProgressStore';
import type { Mission, MissionCategory, Reward } from '@/types';
import styles from './MissionsPage.module.css';

const TABS: { key: MissionCategory; label: string }[] = [
  { key: 'daily', label: 'Daily' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'career', label: 'Career' },
  { key: 'event', label: 'Event' },
];

const listMotion = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
const itemMotion = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } },
};

/** A mission whose reward is sitting there waiting to be collected. */
const isClaimable = (mission: Mission) => mission.completed && !mission.claimed;

/** Chips for every reward field the mission grants. */
function RewardChips({ reward }: { reward: Reward }) {
  const chips: { label: string; className: string }[] = [];
  if (reward.coins) chips.push({ label: `🪙 ${reward.coins}`, className: styles.chipCoins });
  if (reward.gems) chips.push({ label: `💎 ${reward.gems}`, className: styles.chipGems });
  if (reward.hintTokens) chips.push({ label: `💡 ${reward.hintTokens}`, className: styles.chipHints });
  if (reward.shuffleTokens) chips.push({ label: `🔀 ${reward.shuffleTokens}`, className: styles.chipShuffles });
  if (reward.xp) chips.push({ label: `✨ ${reward.xp} XP`, className: styles.chipXp });

  if (chips.length === 0) return null;

  return (
    <div className={styles.chips} aria-label="Rewards">
      {chips.map((chip) => (
        <span key={chip.label} className={`${styles.chip} ${chip.className}`}>
          {chip.label}
        </span>
      ))}
    </div>
  );
}

/**
 * Missions screen — daily / weekly / career / event objectives with their
 * progress and claimable rewards. Claiming grants the full reward through
 * the progress store.
 */
export const MissionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState<MissionCategory>('daily');
  const { missions, claimMissionReward } = useProgressStore();

  const filtered = missions.filter((m) => m.category === tab);
  const claimableTotal = missions.filter(isClaimable).length;

  const handleClaim = (missionId: string) => {
    // claimMissionReward grants the full reward and marks the mission as claimed.
    claimMissionReward(missionId);
  };

  return (
    <div className={`page-container ${styles.page}`}>
      <div className={`page-content ${styles.content}`}>
        <header className={styles.header}>
          <button
            onClick={() => navigate('/lobby')}
            className={`${styles.backButton} press-scale`}
            aria-label="Back"
            type="button"
          >
            <ArrowLeft size={20} />
          </button>
          <div className={styles.headerCopy}>
            <h1 className="page-title">Missions</h1>
            <p className="page-subtitle">Complete objectives, collect the rewards</p>
          </div>
          {claimableTotal > 0 && (
            <span className={styles.counter}>
              <Gift size={14} aria-hidden="true" /> {claimableTotal} ready
            </span>
          )}
        </header>

        <div className={styles.tabs} role="tablist" aria-label="Mission categories">
          {TABS.map((t) => {
            const hasReward = missions.some((m) => m.category === t.key && isClaimable(m));
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={[styles.tab, 'press-scale', tab === t.key ? styles.tabActive : '']
                  .filter(Boolean)
                  .join(' ')}
              >
                {t.label}
                {hasReward && <span className={styles.tabDot} aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {filtered.length === 0 ? (
          <div className={styles.emptyWrap}>
            <EmptyState
              icon="📋"
              title="Nothing here yet"
              description={`No ${tab} missions are available right now. Check back soon.`}
            />
          </div>
        ) : (
          <motion.div
            className={styles.list}
            variants={listMotion}
            initial="hidden"
            animate="visible"
          >
            {filtered.map((mission) => {
              const claimable = isClaimable(mission);
              const pct = Math.min(100, (mission.progress / mission.target) * 100);
              return (
                <motion.div
                  key={mission.id}
                  variants={itemMotion}
                  className={[
                    'glass-panel',
                    'press-scale',
                    styles.card,
                    claimable
                      ? styles.cardClaimable
                      : mission.claimed
                        ? styles.cardClaimed
                        : styles.cardActive,
                  ].join(' ')}
                >
                  <div className={styles.cardTop}>
                    <span className={styles.missionIcon} aria-hidden="true">
                      {mission.icon}
                    </span>
                    <div className={styles.cardCopy}>
                      <div className={styles.title}>{mission.title}</div>
                      <div className={styles.description}>{mission.description}</div>
                    </div>
                    <RewardChips reward={mission.reward} />
                  </div>

                  <div
                    className={`progress-bar ${styles.progress}`}
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={mission.target}
                    aria-valuenow={Math.min(mission.progress, mission.target)}
                    aria-label={`${mission.title} progress`}
                  >
                    <motion.div
                      className={`progress-bar-fill ${mission.completed ? 'gold' : 'jade'}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                    />
                  </div>

                  <div className={styles.footer}>
                    <span
                      className={`${styles.count} ${mission.completed ? styles.countDone : ''}`}
                    >
                      {mission.progress}/{mission.target}
                    </span>
                    {claimable ? (
                      <button
                        type="button"
                        onClick={() => handleClaim(mission.id)}
                        className={`btn btn-gold btn-sm ${styles.claimButton}`}
                      >
                        <Gift size={14} aria-hidden="true" /> Claim
                      </button>
                    ) : mission.claimed ? (
                      <span className={styles.claimedChip}>
                        <Check size={14} aria-hidden="true" /> Claimed
                      </span>
                    ) : (
                      <span className={styles.lockedChip}>In progress</span>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default MissionsPage;
