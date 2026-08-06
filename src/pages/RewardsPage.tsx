import React from 'react';
import { Flame, Gift } from 'lucide-react';
import { MobileHeader } from '@/components/navigation/MobileHeader';
import {
  CurrencyBadge,
  EmptyState,
  PrimaryButton,
  useToast,
  type CurrencyType,
} from '@/components/common';
import { DAILY_LOGIN_REWARDS, useRewardStore } from '@/stores/useRewardStore';
import type { Reward } from '@/types';
import styles from './RewardsPage.module.css';

const DAILY_DAYS = DAILY_LOGIN_REWARDS.length;

function rewardCurrencyType(reward: Reward): CurrencyType {
  if (reward.coins) return 'coins';
  if (reward.gems) return 'gems';
  if (reward.hintTokens) return 'hint-tokens';
  if (reward.shuffleTokens) return 'shuffle-tokens';
  if (reward.xp) return 'xp';
  return 'stars';
}

function rewardAmount(reward: Reward): number {
  return (
    reward.coins ??
    reward.gems ??
    reward.hintTokens ??
    reward.shuffleTokens ??
    reward.xp ??
    reward.stars ??
    0
  );
}

function rewardEmoji(reward: Reward): string {
  if (reward.coins) return '🪙';
  if (reward.gems) return '💎';
  if (reward.hintTokens) return '💡';
  if (reward.shuffleTokens) return '🔀';
  if (reward.xp) return '✨';
  if (reward.stars) return '⭐';
  return '🎁';
}

function rewardSummary(reward: Reward): string {
  const parts: string[] = [];
  if (reward.coins) parts.push(`${reward.coins.toLocaleString()} coins`);
  if (reward.gems) parts.push(`${reward.gems.toLocaleString()} gems`);
  if (reward.hintTokens) parts.push(`${reward.hintTokens} hint token${reward.hintTokens > 1 ? 's' : ''}`);
  if (reward.shuffleTokens) parts.push(`${reward.shuffleTokens} shuffle token${reward.shuffleTokens > 1 ? 's' : ''}`);
  if (reward.xp) parts.push(`${reward.xp.toLocaleString()} XP`);
  if (reward.stars) parts.push(`${reward.stars} stars`);
  return parts.join(', ') || 'reward';
}

function timeAgo(timestamp: number): string {
  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/**
 * Rewards center — the 7-day daily login calendar, reward chests from
 * various sources and a history of recently claimed rewards. All state lives
 * in the reward store.
 */
export const RewardsPage: React.FC = () => {
  const toast = useToast();
  const loginStreak = useRewardStore((state) => state.loginStreak);
  const dailyRewardsClaimed = useRewardStore((state) => state.dailyRewardsClaimed);
  const chests = useRewardStore((state) => state.chests);
  const recentRewards = useRewardStore((state) => state.recentRewards);
  const claimDailyReward = useRewardStore((state) => state.claimDailyReward);
  const canClaimDailyReward = useRewardStore((state) => state.canClaimDailyReward);
  const claimChest = useRewardStore((state) => state.claimChest);

  const claimedCount = dailyRewardsClaimed.length;

  const handleClaimDaily = (dayIndex: number) => {
    const reward = claimDailyReward(dayIndex);
    if (reward) {
      toast.success(`Claimed: +${rewardSummary(reward)}`);
    } else {
      toast.info('This reward cannot be claimed yet');
    }
  };

  const handleOpenChest = (id: string) => {
    const reward = claimChest(id);
    if (reward) {
      toast.success(`Opened chest: +${rewardSummary(reward)}`);
    }
  };

  return (
    <div className={`page-container ${styles.page}`}>
      <MobileHeader title="Rewards" showBack dark />

      <div className={styles.content}>
        {/* ── Daily login rewards ──────────────────────────── */}
        <section aria-label="Daily login rewards">
          <div className={styles.streakCard}>
            <div className={styles.streakHeader}>
              <span className={styles.streakIcon} aria-hidden="true">
                <Flame size={22} color="var(--color-gold-light)" />
              </span>
              <div>
                <h2 className={styles.sectionTitle} style={{ marginBottom: 0 }}>
                  Daily Login Rewards
                </h2>
                <p className={styles.streakText}>
                  Day {Math.min(loginStreak, DAILY_DAYS)} of {DAILY_DAYS} · {loginStreak} day
                  {loginStreak === 1 ? '' : 's'} logged in
                </p>
              </div>
            </div>

            <div
              className={styles.progressTrack}
              role="progressbar"
              aria-label="Login week progress"
              aria-valuenow={claimedCount}
              aria-valuemin={0}
              aria-valuemax={DAILY_DAYS}
            >
              <div
                className={styles.progressFill}
                style={{ width: `${(claimedCount / DAILY_DAYS) * 100}%` }}
              />
            </div>

            <div className={styles.daysRow}>
              {DAILY_LOGIN_REWARDS.map((reward, index) => {
                const isClaimed = dailyRewardsClaimed.includes(index);
                const isClaimable = canClaimDailyReward(index);
                const isNext = !isClaimed && !isClaimable && index === loginStreak && loginStreak < DAILY_DAYS;
                const isCurrent = isClaimable || isNext;
                const isFuture = !isClaimed && !isCurrent;

                return (
                  <div
                    key={index}
                    className={`${styles.dayCard} ${
                      isClaimed ? styles.dayClaimed : isCurrent ? styles.dayCurrent : styles.dayFuture
                    }`}
                  >
                    {isClaimed && (
                      <span className={styles.dayCheck} aria-hidden="true">
                        ✓
                      </span>
                    )}
                    <span className={styles.dayLabel}>Day {index + 1}</span>
                    <span className={styles.dayReward} aria-label={rewardSummary(reward)}>
                      <CurrencyBadge
                        type={rewardCurrencyType(reward)}
                        amount={rewardAmount(reward)}
                        size="sm"
                      />
                    </span>
                    {isCurrent && (
                      <PrimaryButton
                        variant="primary"
                        size="sm"
                        onClick={() => handleClaimDaily(index)}
                        disabled={!isClaimable}
                      >
                        {isClaimable ? 'Claim' : 'Tomorrow'}
                      </PrimaryButton>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Reward chests ────────────────────────────────── */}
        <section aria-label="Reward chests">
          <h2 className={styles.sectionTitle}>
            <Gift size={18} color="var(--color-gold)" /> Reward Chests
          </h2>
          {chests.length === 0 ? (
            <EmptyState
              icon="🧰"
              title="No chests available"
              description="Chests from events and milestones will show up here."
            />
          ) : (
            <div className={styles.chestGrid}>
              {chests.map((chest) => (
                <div
                  key={chest.id}
                  className={`${styles.chestCard} ${chest.claimed ? styles.chestClaimed : ''}`}
                >
                  <div
                    className={`${styles.chest} ${chest.claimed ? styles.chestOpen : ''}`}
                    aria-hidden="true"
                  >
                    {chest.claimed && <div className={styles.chestGlow} />}
                    <div className={styles.chestLid} />
                    <div className={styles.chestBody} />
                    <div className={styles.chestLock} />
                  </div>
                  <span className={styles.chestName}>{chest.name}</span>
                  <span className={styles.chestSource}>{chest.source}</span>
                  <span className={styles.chestRewards}>{rewardSummary(chest.rewards)}</span>
                  <span className={styles.chestCondition} title={chest.description}>
                    {chest.unlockCondition}
                  </span>
                  {chest.claimed ? (
                    <span className="badge badge-jade">Claimed</span>
                  ) : (
                    <PrimaryButton
                      variant="gold"
                      size="sm"
                      onClick={() => handleOpenChest(chest.id)}
                    >
                      Open
                    </PrimaryButton>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* ── Recent rewards ───────────────────────────────── */}
        <section aria-label="Recent rewards">
          <h2 className={styles.sectionTitle}>Recent Rewards</h2>
          {recentRewards.length === 0 ? (
            <EmptyState
              icon="🎁"
              title="No rewards yet"
              description="Claim daily login rewards and open chests to see them here."
            />
          ) : (
            <ul className={styles.recentList}>
              {recentRewards.map((recent) => (
                <li key={recent.id} className={styles.recentRow}>
                  <span className={styles.recentIcon} aria-hidden="true">
                    {rewardEmoji(recent.reward)}
                  </span>
                  <div className={styles.recentInfo}>
                    <span className={styles.recentLabel}>{recent.label}</span>
                    <span className={styles.recentDetail}>{rewardSummary(recent.reward)}</span>
                  </div>
                  <time
                    className={styles.recentTime}
                    dateTime={new Date(recent.claimedAt).toISOString()}
                    title={new Date(recent.claimedAt).toLocaleString()}
                  >
                    {timeAgo(recent.claimedAt)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default RewardsPage;
