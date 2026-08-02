import type { LeaderboardEntry } from '@/types';

interface MockPlayerBase {
  name: string;
  avatarId: string;
  country: string;
  level: number;
}

interface LeaderboardDatum extends MockPlayerBase {
  score: number;
  time?: number;
  streak?: number;
}

/**
 * Pool of fictional players used to populate the leaderboards.
 */
const PLAYER_POOL: MockPlayerBase[] = [
  { name: 'Wei Chen', avatarId: 'panda', country: 'CN', level: 42 },
  { name: 'Aiko Tanaka', avatarId: 'fox', country: 'JP', level: 38 },
  { name: 'Priya Patel', avatarId: 'owl', country: 'IN', level: 35 },
  { name: 'Mateo Silva', avatarId: 'tiger', country: 'BR', level: 33 },
  { name: "Liam O'Connor", avatarId: 'penguin', country: 'IE', level: 31 },
  { name: 'Sofia Rossi', avatarId: 'koala', country: 'IT', level: 29 },
  { name: 'Yuki Nakamura', avatarId: 'lion', country: 'JP', level: 28 },
  { name: 'Hans Müller', avatarId: 'frog', country: 'DE', level: 26 },
  { name: 'Elena Petrova', avatarId: 'cat', country: 'RU', level: 25 },
  { name: 'Kwame Mensah', avatarId: 'rabbit', country: 'GH', level: 24 },
  { name: 'Fatima Zahra', avatarId: 'monkey', country: 'MA', level: 22 },
  { name: 'Diego Fernández', avatarId: 'unicorn', country: 'MX', level: 21 },
  { name: 'Emma Larsson', avatarId: 'panda', country: 'SE', level: 20 },
  { name: 'Ananya Sharma', avatarId: 'fox', country: 'IN', level: 19 },
  { name: 'Lucas Moreau', avatarId: 'owl', country: 'FR', level: 18 },
  { name: 'Ingrid Berg', avatarId: 'tiger', country: 'NO', level: 17 },
  { name: 'Tomás Rivera', avatarId: 'penguin', country: 'ES', level: 16 },
  { name: 'Zainab Al-Farsi', avatarId: 'koala', country: 'AE', level: 15 },
  { name: 'Kenji Watanabe', avatarId: 'lion', country: 'JP', level: 14 },
  { name: 'Amelia Clarke', avatarId: 'frog', country: 'GB', level: 13 },
];

const CURRENT_PLAYER: MockPlayerBase = {
  name: 'You',
  avatarId: 'panda',
  country: 'US',
  level: 12,
};

// ─── Builders ──────────────────────────────────────────────

function descendingValues(from: number, to: number, count: number): number[] {
  const values: number[] = [];
  for (let i = 0; i < count; i += 1) {
    values.push(Math.round(from - ((from - to) * i) / Math.max(1, count - 1)));
  }
  return values;
}

function midpoint(a: number, b: number): number {
  return Math.round((a + b) / 2);
}

function zipStats(
  players: MockPlayerBase[],
  stats: { score: number; time?: number; streak?: number }[],
): LeaderboardDatum[] {
  return players.map((player, index) => ({ ...player, ...stats[index] }));
}

/**
 * Insert the current player at the given index (0-based -> rank = index + 1)
 * and assign sequential ranks to the merged list.
 */
function buildBoard(
  aiPlayers: LeaderboardDatum[],
  insertIndex: number,
  currentPlayer: LeaderboardDatum,
): LeaderboardEntry[] {
  const merged = [...aiPlayers];
  merged.splice(insertIndex, 0, currentPlayer);
  return merged.map((entry, index) => ({
    rank: index + 1,
    playerName: entry.name,
    avatarId: entry.avatarId,
    country: entry.country,
    level: entry.level,
    score: entry.score,
    time: entry.time,
    streak: entry.streak,
    isCurrentPlayer: entry === currentPlayer,
  }));
}

// ─── Leaderboards ──────────────────────────────────────────

export function getGlobalLeaderboard(): LeaderboardEntry[] {
  const scores = descendingValues(128400, 21300, 19);
  const ai = zipStats(
    PLAYER_POOL.slice(0, 19),
    scores.map((score) => ({ score })),
  );
  return buildBoard(ai, 6, {
    ...CURRENT_PLAYER,
    score: midpoint(scores[5], scores[6]),
  });
}

export function getCountryLeaderboard(country: string): LeaderboardEntry[] {
  const local = PLAYER_POOL.filter((player) => player.country === country).slice(0, 5);
  const fillers = PLAYER_POOL.filter((player) => player.country !== country)
    .slice(0, 5 - local.length)
    .map((player) => ({ ...player, country }));
  const scores = descendingValues(56800, 8700, 5);
  const ai = zipStats(
    [...local, ...fillers],
    scores.map((score) => ({ score })),
  );
  return buildBoard(ai, 1, {
    ...CURRENT_PLAYER,
    country,
    score: midpoint(scores[0], scores[1]),
  });
}

export function getFriendsLeaderboard(): LeaderboardEntry[] {
  const scores = descendingValues(38500, 7200, 9);
  const ai = zipStats(
    PLAYER_POOL.slice(0, 9),
    scores.map((score) => ({ score })),
  );
  return buildBoard(ai, 2, {
    ...CURRENT_PLAYER,
    score: midpoint(scores[1], scores[2]),
  });
}

export function getWeeklyLeaderboard(): LeaderboardEntry[] {
  const scores = descendingValues(7200, 950, 19);
  const ai = zipStats(
    PLAYER_POOL.slice(0, 19),
    scores.map((score) => ({ score })),
  );
  return buildBoard(ai, 3, {
    ...CURRENT_PLAYER,
    score: midpoint(scores[2], scores[3]),
  });
}

export function getDailyChallengeLeaderboard(): LeaderboardEntry[] {
  const scores = descendingValues(4650, 980, 19);
  const ai = zipStats(
    PLAYER_POOL.slice(0, 19),
    scores.map((score) => ({ score })),
  );
  return buildBoard(ai, 11, {
    ...CURRENT_PLAYER,
    score: midpoint(scores[10], scores[11]),
  });
}

export function getFastestTimeLeaderboard(): LeaderboardEntry[] {
  const times = descendingValues(96, 512, 19);
  const ai = zipStats(
    PLAYER_POOL.slice(0, 19),
    times.map((time) => ({ score: time, time })),
  );
  return buildBoard(ai, 8, {
    ...CURRENT_PLAYER,
    score: midpoint(times[7], times[8]),
    time: midpoint(times[7], times[8]),
  });
}

export function getMostBoardsLeaderboard(): LeaderboardEntry[] {
  const boards = descendingValues(1840, 210, 19);
  const ai = zipStats(
    PLAYER_POOL.slice(0, 19),
    boards.map((score) => ({ score })),
  );
  return buildBoard(ai, 14, {
    ...CURRENT_PLAYER,
    score: midpoint(boards[13], boards[14]),
  });
}

export function getHighestComboLeaderboard(): LeaderboardEntry[] {
  const combos = descendingValues(32, 4, 19);
  const ai = zipStats(
    PLAYER_POOL.slice(0, 19),
    combos.map((score) => ({ score })),
  );
  return buildBoard(ai, 5, {
    ...CURRENT_PLAYER,
    score: midpoint(combos[4], combos[5]),
  });
}

export function getLongestStreakLeaderboard(): LeaderboardEntry[] {
  const streaks = descendingValues(63, 3, 19);
  const ai = zipStats(
    PLAYER_POOL.slice(0, 19),
    streaks.map((streak) => ({ score: streak, streak })),
  );
  return buildBoard(ai, 10, {
    ...CURRENT_PLAYER,
    score: midpoint(streaks[9], streaks[10]),
    streak: midpoint(streaks[9], streaks[10]),
  });
}
