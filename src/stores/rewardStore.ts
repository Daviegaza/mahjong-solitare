import { create } from 'zustand';
import type { Achievement, Reward } from '@/types';
import { loadData, saveData } from '@/engine/persistence';
import { applyReward } from './applyReward';

const REWARDS_KEY = 'mahjong-solitaire:rewards';

interface RewardState {
  loginStreak: number;
  lastLoginDate: string;
  dailyRewardsClaimed: string[];
  claimDailyReward: () => Reward | null;
  canClaimDailyReward: () => boolean;
  /** Grants an achievement's reward once it unlocks. Returns the reward or null. */
  claimAchievementReward: (achievement: Achievement) => Reward | null;
  loadRewards: () => void;
}

const LOGIN_REWARDS: Reward[] = [
  { coins: 50 },
  { coins: 100, hintTokens: 1 },
  { coins: 150 },
  { gems: 1, coins: 200 },
  { coins: 250, hintTokens: 2 },
  { gems: 2, coins: 300 },
  { gems: 5, coins: 500, hintTokens: 3 },
];

export const useRewardStore = create<RewardState>()((set, get) => ({
  loginStreak: typeof window !== 'undefined' ? loadData<number>(`${REWARDS_KEY}:streak`, 0) : 0,
  lastLoginDate: typeof window !== 'undefined' ? loadData<string>(`${REWARDS_KEY}:lastDate`, '') : '',
  dailyRewardsClaimed: typeof window !== 'undefined' ? loadData<string[]>(`${REWARDS_KEY}:claimed`, []) : [],

  claimDailyReward: () => {
    const { loginStreak, dailyRewardsClaimed } = get();
    const today = new Date().toISOString().split('T')[0];
    if (dailyRewardsClaimed.includes(today)) return null;
    const reward = LOGIN_REWARDS[loginStreak % 7];
    const newStreak = loginStreak + 1;
    const newClaimed = [...dailyRewardsClaimed, today];
    saveData(`${REWARDS_KEY}:streak`, newStreak);
    saveData(`${REWARDS_KEY}:lastDate`, today);
    saveData(`${REWARDS_KEY}:claimed`, newClaimed);
    set({ loginStreak: newStreak, lastLoginDate: today, dailyRewardsClaimed: newClaimed });
    return reward;
  },

  canClaimDailyReward: () => {
    const { dailyRewardsClaimed } = get();
    const today = new Date().toISOString().split('T')[0];
    return !dailyRewardsClaimed.includes(today);
  },

  claimAchievementReward: (achievement) => {
    if (!achievement.reward) return null;
    applyReward(achievement.reward);
    return achievement.reward;
  },

  loadRewards: () => {
    set({
      loginStreak: loadData<number>(`${REWARDS_KEY}:streak`, 0),
      lastLoginDate: loadData<string>(`${REWARDS_KEY}:lastDate`, ''),
      dailyRewardsClaimed: loadData<string[]>(`${REWARDS_KEY}:claimed`, []),
    });
  },
}));
