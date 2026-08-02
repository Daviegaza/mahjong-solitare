import { useCallback, useEffect, useMemo, useState } from 'react';
import { addDays, toDateString } from '@/utils/dates';
import { useLocalStorage } from './useLocalStorage';
import { useCountdown } from './useCountdown';
import { getLayoutMeta } from '@/data/layouts';
import type { ChallengeObjective, DailyChallenge, GameConfig } from '@/types';

const DAY_MS = 86_400_000;
const CALENDAR_WINDOW_DAYS = 7;
const CHALLENGES_KEY = 'mahjong-solitaire:daily-challenges';
const STREAK_KEY = 'mahjong-solitaire:daily-streak';

/**
 * Layout ids the daily challenge rotates through (all real, playable
 * layouts from `src/data/layouts`).
 */
const DAILY_LAYOUT_POOL = [
  'turtle',
  'dragon',
  'pagoda',
  'temple',
  'bridge',
  'spiral',
  'classic-stack',
  'mini-turtle',
  'beginner-flat',
  'heart',
  'fish',
  'butterfly',
  'pyramid',
  'fortress',
];

/** One day of the monthly calendar view. */
export interface CalendarDayInfo {
  date: string;
  day: number;
  completed: boolean;
  bestScore: number;
  isToday: boolean;
}

/**
 * Daily challenge logic: one deterministic challenge per local calendar day
 * (seeded by the date), persisted completion/best-score state, streak
 * tracking, a calendar overview, and a countdown to the next challenge.
 */
export function useDailyChallenge(): {
  todayChallenge: DailyChallenge | null;
  isCompleted: boolean;
  startChallenge: () => GameConfig;
  completeChallenge: (score: number, timeMs: number) => void;
  calendarDays: { date: string; completed: boolean; isToday: boolean }[];
  /** Every day of the given month (0-based) with completion info. */
  calendarMonth: (year: number, month: number) => CalendarDayInfo[];
  streak: number;
  timeUntilNext: string;
} {
  const [challenges, setChallenges] = useLocalStorage<DailyChallenge[]>(CHALLENGES_KEY, []);
  const [streak, setStreak] = useLocalStorage<number>(STREAK_KEY, 0);

  // Ticking "now" so the challenge, calendar, and countdown roll over at
  // midnight even if the app stays open.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const todayKey = useMemo(() => toDateString(new Date(now)), [now]);

  const todayChallenge = useMemo<DailyChallenge>(
    () =>
      challenges.find((challenge) => challenge.date === todayKey) ??
      generateDailyChallenge(todayKey),
    [challenges, todayKey],
  );

  const isCompleted = todayChallenge.completed;

  const startChallenge = useCallback((): GameConfig => {
    return {
      mode: 'daily-challenge',
      layoutId: todayChallenge.layoutId,
      seed: todayChallenge.seed,
      shufflesAllowed: 2,
      hintsAllowed: 2,
      timeLimitMs: 0, // 0 = no time limit
      timedScore: true,
      useTimer: true,
      bonusObjectives: todayChallenge.objectives,
    };
  }, [todayChallenge]);

  const completeChallenge = useCallback(
    (score: number, timeMs: number) => {
      if (todayChallenge.completed) return; // already completed today

      const updated: DailyChallenge = {
        ...todayChallenge,
        completed: true,
        bestScore: Math.max(todayChallenge.bestScore, score),
        bestTime:
          todayChallenge.bestTime === null ? timeMs : Math.min(todayChallenge.bestTime, timeMs),
      };
      setChallenges((previous) => {
        const exists = previous.some((challenge) => challenge.date === todayChallenge.date);
        return exists
          ? previous.map((challenge) =>
              challenge.date === todayChallenge.date ? updated : challenge,
            )
          : [...previous, updated];
      });

      const yesterdayKey = addDays(toDateString(new Date(now)), -1);
      const yesterdayCompleted = challenges.some(
        (challenge) => challenge.date === yesterdayKey && challenge.completed,
      );
      setStreak(yesterdayCompleted ? (previous) => previous + 1 : 1);
    },
    [todayChallenge, challenges, now, setChallenges, setStreak],
  );

  const calendarDays = useMemo(() => {
    const days: { date: string; completed: boolean; isToday: boolean }[] = [];
    for (let i = CALENDAR_WINDOW_DAYS - 1; i >= 0; i--) {
      const dateKey = addDays(toDateString(new Date(now)), -i);
      const challenge = challenges.find((c) => c.date === dateKey);
      days.push({ date: dateKey, completed: challenge?.completed ?? false, isToday: i === 0 });
    }
    return days;
  }, [now, challenges]);

  /** Every day of a given month (0-based month), oldest first. */
  const calendarMonth = useCallback(
    (year: number, month: number): CalendarDayInfo[] => {
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const todayKey = toDateString(new Date(now));
      const result: CalendarDayInfo[] = [];
      for (let day = 1; day <= daysInMonth; day += 1) {
        const dateKey = toDateString(new Date(year, month, day));
        const challenge = challenges.find((c) => c.date === dateKey);
        result.push({
          date: dateKey,
          day,
          completed: challenge?.completed ?? false,
          bestScore: challenge?.bestScore ?? 0,
          isToday: dateKey === todayKey,
        });
      }
      return result;
    },
    [challenges, now],
  );

  const nextMidnight = useMemo(() => {
    const d = new Date(now);
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  }, [now]);

  const countdown = useCountdown(nextMidnight);
  const timeUntilNext = countdown.formatted;

  return {
    todayChallenge,
    isCompleted,
    startChallenge,
    completeChallenge,
    calendarDays,
    calendarMonth,
    streak,
    timeUntilNext,
  };
}

/** FNV-1a hash so the same date always produces the same challenge. */
function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function generateDailyChallenge(dateKey: string): DailyChallenge {
  const seed = hashString(dateKey);
  const layoutId = DAILY_LAYOUT_POOL[seed % DAILY_LAYOUT_POOL.length];
  const objectives: ChallengeObjective[] = [
    { type: 'clear-board', description: 'Clear the board' },
  ];
  const difficulty = getLayoutMeta(layoutId).difficulty;
  return {
    date: dateKey,
    layoutId,
    seed,
    difficulty,
    objectives,
    reward: { coins: 100, gems: 5 },
    completed: false,
    bestScore: 0,
    bestTime: null,
  };
}
