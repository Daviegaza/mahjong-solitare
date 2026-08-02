import type { AppNotification } from '@/types';

/**
 * Notifications shown to a brand new player during onboarding.
 */
export function createWelcomeNotifications(): AppNotification[] {
  const now = Date.now();
  return [
    {
      id: 'welcome-gift',
      title: 'Welcome Gift',
      message: 'Your welcome pack is ready: 500 coins and 20 gems are waiting for you.',
      type: 'reward',
      read: false,
      createdAt: now - 60_000,
      action: { label: 'Claim', route: '/shop' },
    },
    {
      id: 'welcome-tip',
      title: 'Quick Tip',
      message: 'A tile is free when at least one side and its top are open. Look for free tiles first!',
      type: 'system',
      read: false,
      createdAt: now - 120_000,
    },
    {
      id: 'welcome-missions',
      title: 'Daily Missions',
      message: 'Daily missions refresh every day. Complete them to earn coins, gems and XP.',
      type: 'mission',
      read: false,
      createdAt: now - 180_000,
      action: { label: 'View', route: '/missions' },
    },
    {
      id: 'welcome-achievements',
      title: 'Achievements',
      message: 'Earn achievements as you play. Your first match is just one tap away.',
      type: 'achievement',
      read: false,
      createdAt: now - 240_000,
      action: { label: 'Browse', route: '/achievements' },
    },
  ];
}

/**
 * Generate a fresh notification for today's daily challenge.
 */
export function generateDailyNotification(): AppNotification {
  const today = new Date().toISOString().slice(0, 10);
  return {
    id: `daily-${today}`,
    title: 'Daily Challenge Ready',
    message: 'A new daily challenge is waiting for you. Complete it to earn bonus rewards and extend your streak!',
    type: 'daily',
    read: false,
    createdAt: Date.now(),
    action: { label: 'Play', route: '/daily' },
  };
}
