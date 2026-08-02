// ─── Reward Store ───────────────────────────────────────────────────────────
// Rewards center state: the daily login streak with its 7-day reward cycle,
// reward chests from various sources and a history of recently claimed
// rewards. A login on consecutive days extends the streak (otherwise it
// resets to 1); each streak day unlocks the matching slot of the 7-day cycle,
// and every slot can be claimed once. Claims grant their rewards through
// `applyReward` and everything is persisted to localStorage.

import { create } from 'zustand';
import { loadData, saveData } from '@/engine/persistence';
import type { Reward } from '@/types';
import { isYesterdayKey, toDateKey } from '@/utils/format';
import { generateId } from '@/utils';
import { applyReward } from './applyReward';
import { usePlayerStore } from './playerStore';

const REWARDS_KEY = 'mahjong-solitaire:rewards';
const CYCLE_LENGTH = 7;
const MAX_RECENT_REWARDS = 20;

/** The 7-day login reward cycle. Day 1 is index 0. */
export const DAILY_LOGIN_REWARDS: Reward[] = [
  { coins: 100 },
  { coins: 150, gems: 3 },
  { coins: 200 },
  { gems: 5, coins: 100 },
  { coins: 300, hintTokens: 1 },
  { coins: 400, shuffleTokens: 1 },
  { gems: 15, coins: 500 },
];

export function getDailyRewardForDay(dayIndex: number): Reward | null {
  if (dayIndex < 0 || dayIndex >= CYCLE_LENGTH) return null;
  return DAILY_LOGIN_REWARDS[dayIndex];
}

export interface RewardChestSpec {
  id: string;
  name: string;
  description: string;
  /** Where the chest came from (shown on the card). */
  source: string;
  rewards: Reward;
  claimed: boolean;
  unlockCondition: string;
}

const CHEST_CATALOG: RewardChestSpec[] = [
  {
    id: 'first-clear',
    name: 'First Clear Chest',
    description: 'Awarded for clearing your very first board.',
    source: 'First Board',
    rewards: { coins: 200 },
    claimed: false,
    unlockCondition: 'Clear your first board',
  },
  {
    id: 'daily-challenge',
    name: 'Daily Challenge Chest',
    description: "Finish today's daily challenge to open it.",
    source: 'Daily Challenge',
    rewards: { coins: 150, gems: 3 },
    claimed: false,
    unlockCondition: 'Complete the daily challenge',
  },
  {
    id: 'level-up',
    name: 'Level Up Chest',
    description: 'Reach level 5 to earn this chest.',
    source: 'Level 5',
    rewards: { coins: 300, hintTokens: 1 },
    claimed: false,
    unlockCondition: 'Reach level 5',
  },
  {
    id: 'login-streak',
    name: 'Login Streak Chest',
    description: 'Log in 7 days in a row to unlock this chest.',
    source: 'Login Streak',
    rewards: { gems: 15 },
    claimed: false,
    unlockCondition: '7-day login streak',
  },
  {
    id: 'adventure',
    name: 'Adventure Chest',
    description: 'Clear Adventure Region 1 for this reward.',
    source: 'Adventure',
    rewards: { coins: 400, shuffleTokens: 1 },
    claimed: false,
    unlockCondition: 'Clear Adventure Region 1',
  },
  {
    id: 'event',
    name: 'Festival Event Chest',
    description: 'Complete the Autumn Festival event to open it.',
    source: 'Event',
    rewards: { coins: 500, gems: 10 },
    claimed: false,
    unlockCondition: 'Complete the festival event',
  },
];

export interface RecentReward {
  id: string;
  label: string;
  reward: Reward;
  claimedAt: number;
}

interface RewardSave {
  loginStreak: number;
  lastLoginDate: string;
  dailyRewardsClaimed: number[];
  chests?: RewardChestSpec[];
  recentRewards?: RecentReward[];
}

const defaultRewardSave: RewardSave = {
  loginStreak: 0,
  lastLoginDate: '',
  dailyRewardsClaimed: [],
  chests: CHEST_CATALOG.map((chest) => ({ ...chest })),
  recentRewards: [],
};

const initialSave =
  typeof window === 'undefined'
    ? defaultRewardSave
    : loadData<RewardSave>(REWARDS_KEY, defaultRewardSave);

/** Merges the stored claimed flags back onto the chest catalog. */
function mergeChests(
  catalog: RewardChestSpec[],
  stored: RewardChestSpec[] | undefined,
): RewardChestSpec[] {
  if (!Array.isArray(stored) || stored.length === 0) return catalog.map((chest) => ({ ...chest }));
  const storedById = new Map(stored.map((chest) => [chest.id, chest]));
  return catalog.map((chest) => {
    const saved = storedById.get(chest.id);
    return saved ? { ...chest, claimed: saved.claimed } : { ...chest };
  });
}

interface RewardState {
  loginStreak: number;
  lastLoginDate: string;
  dailyRewardsClaimed: number[];
  /** Reward chests from various sources, with claimed state. */
  chests: RewardChestSpec[];
  /** Most recently claimed rewards (newest first). */
  recentRewards: RecentReward[];

  /** Registers today's login: extends or resets the streak, clears claimed slots. */
  registerLogin: () => void;
  /** Claims the reward for `dayIndex` (0-6). Returns the reward or null. */
  claimDailyReward: (dayIndex: number) => Reward | null;
  /** True when `dayIndex` can be claimed right now. */
  canClaimDailyReward: (dayIndex: number) => boolean;
  /** The reward for `dayIndex` (0-6), or null out of range. */
  getDailyReward: (dayIndex: number) => Reward | null;
  /** Opens (claims) a chest. Returns the granted reward, or null when unavailable. */
  claimChest: (id: string) => Reward | null;
  /** Resets streak, claimed slots, chests and history. */
  resetRewards: () => void;
}

export const useRewardStore = create<RewardState>()((set, get) => {
  /** Persists the login/reward payload. */
  function persist(next: RewardSave): void {
    saveData(REWARDS_KEY, next);
  }

  function pushRecent(label: string, reward: Reward): RecentReward[] {
    const recent: RecentReward = {
      id: generateId(),
      label,
      reward,
      claimedAt: Date.now(),
    };
    return [recent, ...get().recentRewards].slice(0, MAX_RECENT_REWARDS);
  }

  return {
    loginStreak: initialSave.loginStreak,
    lastLoginDate: initialSave.lastLoginDate,
    dailyRewardsClaimed: initialSave.dailyRewardsClaimed,
    chests: mergeChests(CHEST_CATALOG, initialSave.chests),
    recentRewards: initialSave.recentRewards ?? [],

    registerLogin: () => {
      const today = toDateKey(new Date());
      const { loginStreak, lastLoginDate, dailyRewardsClaimed } = get();
      if (lastLoginDate === today) return;

      const nextStreak =
        lastLoginDate !== '' && isYesterdayKey(lastLoginDate, today)
          ? loginStreak + 1
          : 1;

      const next: RewardSave = {
        loginStreak: nextStreak,
        lastLoginDate: today,
        dailyRewardsClaimed: [],
        chests: get().chests,
        recentRewards: get().recentRewards,
      };
      persist(next);
      set(next);

      // Keep the player profile streak counters in sync.
      const player = usePlayerStore.getState().player;
      if (player) {
        usePlayerStore.getState().updatePlayer({
          currentStreak: nextStreak,
          bestStreak: Math.max(player.bestStreak, nextStreak),
        });
      }
    },

    claimDailyReward: (dayIndex) => {
      // A claim always implies a login for today.
      if (get().lastLoginDate !== toDateKey(new Date())) {
        get().registerLogin();
      }

      const { loginStreak, dailyRewardsClaimed } = get();
      if (dayIndex < 0 || dayIndex >= CYCLE_LENGTH) return null;
      // Future streak days are not claimable yet.
      if (dayIndex >= loginStreak) return null;
      if (dailyRewardsClaimed.includes(dayIndex)) return null;

      const reward = DAILY_LOGIN_REWARDS[dayIndex];
      if (!reward) return null;

      applyReward(reward);
      const claimed = [...dailyRewardsClaimed, dayIndex].sort((a, b) => a - b);
      const next: RewardSave = {
        loginStreak: get().loginStreak,
        lastLoginDate: get().lastLoginDate,
        dailyRewardsClaimed: claimed,
        chests: get().chests,
        recentRewards: pushRecent(`Daily Login · Day ${dayIndex + 1}`, reward),
      };
      persist(next);
      set(next);
      return reward;
    },

    canClaimDailyReward: (dayIndex) => {
      const { loginStreak, dailyRewardsClaimed, lastLoginDate } = get();
      if (lastLoginDate !== toDateKey(new Date())) return false;
      if (dayIndex < 0 || dayIndex >= CYCLE_LENGTH) return false;
      if (dayIndex >= loginStreak) return false;
      return !dailyRewardsClaimed.includes(dayIndex);
    },

    getDailyReward: (dayIndex) => getDailyRewardForDay(dayIndex),

    claimChest: (id) => {
      const chest = get().chests.find((candidate) => candidate.id === id);
      if (!chest || chest.claimed) return null;

      applyReward(chest.rewards);
      const next: RewardSave = {
        loginStreak: get().loginStreak,
        lastLoginDate: get().lastLoginDate,
        dailyRewardsClaimed: get().dailyRewardsClaimed,
        chests: get().chests.map((candidate) =>
          candidate.id === id ? { ...candidate, claimed: true } : candidate,
        ),
        recentRewards: pushRecent(chest.name, chest.rewards),
      };
      persist(next);
      set(next);
      return chest.rewards;
    },

    resetRewards: () => {
      const next = { ...defaultRewardSave, chests: (defaultRewardSave.chests ?? []).map((c) => ({ ...c })) };
      persist(next);
      set(next);
    },
  };
});

// Register today's login as soon as the module loads in a browser, so the
// streak is current before any screen renders.
if (typeof window !== 'undefined') {
  try {
    useRewardStore.getState().registerLogin();
  } catch (error) {
    console.warn('useRewardStore: failed to register login on init', error);
  }
}
