// ─── Tile Types ───────────────────────────────────────────

export type CurrencyType = 'coins' | 'gems' | 'hint-tokens' | 'shuffle-tokens' | 'stars' | 'xp';

export type MahjongSuit =
  | 'characters'
  | 'bamboo'
  | 'dots'
  | 'winds'
  | 'dragons'
  | 'flowers'
  | 'seasons';

export type Wind = 'east' | 'south' | 'west' | 'north';

export type Dragon = 'red' | 'green' | 'white';

export type TileCategory = 'suited' | 'honor' | 'bonus';

export interface MahjongTile {
  id: string;
  suit: MahjongSuit;
  value?: number;
  wind?: Wind;
  dragon?: Dragon;
  bonusName?: string;
  copyIndex: number;
}

export interface TilePosition {
  x: number;
  y: number;
  z: number;
  rotation?: number;
}

export interface PlacedTile {
  tile: MahjongTile;
  position: TilePosition;
  removed: boolean;
}

export type TileState = 'free' | 'blocked' | 'selected' | 'matched' | 'hint-highlight';

export interface TileSelection {
  tileId: string | null;
  position: TilePosition | null;
}

export interface TileMatch {
  tile1: PlacedTile;
  tile2: PlacedTile;
  timestamp: number;
  score: number;
}

// ─── Layout Types ─────────────────────────────────────────

export type LayoutDifficulty = 'beginner' | 'easy' | 'medium' | 'hard' | 'expert' | 'master';

export interface LayoutDefinition {
  id: string;
  name: string;
  description: string;
  difficulty: LayoutDifficulty;
  tileCount: number;
  layers: number;
  unlockLevel: number;
  unlockCost: number;
  rewardMultiplier: number;
  estimatedMinutes: number;
  positions: TilePosition[];
  previewColor: string;
  category: LayoutCategory;
  isEvent?: boolean;
  isDaily?: boolean;
  isBoss?: boolean;
}

export type LayoutCategory =
  | 'classic'
  | 'animal'
  | 'structure'
  | 'beginner'
  | 'event'
  | 'daily'
  | 'boss';

// ─── Game Types ───────────────────────────────────────────

export type GameMode =
  | 'classic'
  | 'quick-play'
  | 'daily-challenge'
  | 'time-attack'
  | 'zen'
  | 'limited-shuffle'
  | 'memory'
  | 'adventure';

export type GameStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'no-moves'
  | 'won'
  | 'lost'
  | 'abandoned';

export interface GameSession {
  id: string;
  mode: GameMode;
  layoutId: string;
  status: GameStatus;
  startedAt: number;
  pausedAt: number | null;
  endedAt: number | null;
  elapsedMs: number;
  score: number;
  tiles: PlacedTile[];
  removedTileIds: string[];
  moveHistory: GameSnapshot[];
  redoStack: GameSnapshot[];
  hintsUsed: number;
  shufflesUsed: number;
  undosUsed: number;
  combo: ComboState;
  pairsMatched: number;
  totalPairs: number;
  difficultyMultiplier: number;
  seed: number;
}

export interface GameSnapshot {
  tiles: PlacedTile[];
  removedTileIds: string[];
  score: number;
  combo: ComboState;
  hintsUsed: number;
  shufflesUsed: number;
  undosUsed: number;
  pairsMatched: number;
  elapsedMs: number;
  status: GameStatus;
}

export interface GameConfig {
  mode: GameMode;
  layoutId: string;
  seed?: number;
  shufflesAllowed: number;
  hintsAllowed: number;
  timeLimitMs: number;
  timedScore: boolean;
  useTimer: boolean;
  bonusObjectives: ChallengeObjective[];
  /**
   * Consecutive-win streak the round was started with. Drives the "Butler's
   * Gift" starting boosters (see `getStreakBonuses`) and the HUD flame badge.
   * `shufflesAllowed` / `hintsAllowed` already include the streak bonus.
   */
  winStreak?: number;
}

// ─── Hint Types ───────────────────────────────────────────

export interface Hint {
  tile1Id: string;
  tile2Id: string;
  score: number;
  strategicValue: number;
  exposesNewTiles: number;
}

export type HintType = 'pair' | 'single-free' | 'blocked-reason' | 'strategic' | 'auto-remove';

// ─── Shuffle Types ────────────────────────────────────────

export interface ShuffleState {
  available: number;
  used: number;
}

// ─── Score Types ──────────────────────────────────────────

export interface ScoreEvent {
  type: 'match' | 'combo' | 'bonus' | 'penalty' | 'completion';
  value: number;
  multiplier: number;
  timestamp: number;
  description: string;
}

export interface ComboState {
  count: number;
  multiplier: number;
  lastMatchTime: number;
  label: ComboLabel;
}

export type ComboLabel =
  | ''
  | 'Nice Match'
  | 'Sharp Eyes'
  | 'Great Chain'
  | 'Tile Master'
  | 'Mahjong Expert'
  | 'Unstoppable';

// ─── Mission & Achievement Types ──────────────────────────

export type MissionCategory = 'daily' | 'weekly' | 'career' | 'event';
export type AchievementRarity = 'bronze' | 'silver' | 'gold' | 'diamond' | 'legendary';

export interface Mission {
  id: string;
  category: MissionCategory;
  title: string;
  description: string;
  icon: string;
  target: number;
  progress: number;
  completed: boolean;
  claimed: boolean;
  reward: Reward;
  expiresAt: number | null;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  rarity: AchievementRarity;
  progress: number;
  target: number;
  unlocked: boolean;
  unlockedAt: number | null;
  reward: Reward;
}

// ─── Reward Types ─────────────────────────────────────────

export interface Reward {
  coins?: number;
  gems?: number;
  xp?: number;
  hintTokens?: number;
  shuffleTokens?: number;
  stars?: number;
  themeId?: string;
  tileSetId?: string;
  avatarId?: string;
  title?: string;
}

export interface RewardChest {
  id: string;
  name: string;
  description: string;
  rewards: Reward;
  claimed: boolean;
  unlockCondition: string;
}

// ─── Theme & Tile Set Types ───────────────────────────────

export interface Theme {
  id: string;
  name: string;
  description: string;
  previewColor: string;
  price: { coins?: number; gems?: number };
  unlockLevel: number;
  purchased: boolean;
  equipped: boolean;
  category: ThemeCategory;
  cssVariables: Record<string, string>;
}

export type ThemeCategory =
  | 'nature'
  | 'royal'
  | 'modern'
  | 'minimal'
  | 'cultural'
  | 'fantasy';

/** Broad look category for a tile set (used for preview flourishes). */
export type TileFaceStyle = 'classic' | 'dark' | 'neon' | 'crystal' | 'pattern' | 'minimal';

/**
 * The visual identity of a tile set. Every value maps 1:1 onto a
 * `--tile-*` CSS custom property written to the document root when the
 * set is equipped (see `applyTileSetCss`), so the whole look is pure CSS.
 */
export interface TileSetStyle {
  faceStyle: TileFaceStyle;
  /** Face gradient stops: [top, mid, bottom]. */
  faceGradient: [string, string, string];
  borderColor: string;
  borderSelectedColor: string;
  /** Hard 3D edge on the right/bottom of the tile. */
  edgeColor: string;
  /** Darker edge used while the tile is blocked. */
  edgeDarkColor: string;
  /** Base engraving/ink color. */
  textColor: string;
  /** Accent used for selected/hint tinting. */
  accentColor: string;
  /** Glow color for selected/hint halos (defaults to accentColor). */
  glowColor?: string;
  /** Primary symbol color (defaults to textColor). */
  symbolPrimary?: string;
  /** Suit symbol colors — dark sets lighten these for legibility. */
  symbolRed: string;
  symbolGreen: string;
  symbolBlue: string;
  /** Muted marks: wind letters, bonus numbers, copy index. */
  symbolMuted: string;
  /**
   * Text-shadow color behind symbols ('currentcolor' makes each symbol
   * glow in its own hue — used by the neon set). Defaults to none.
   */
  symbolGlow?: string;
  /** Top sheen highlight across the face (defaults to a soft white). */
  sheen?: string;
}

export interface TileSet {
  id: string;
  name: string;
  description: string;
  rarity: AchievementRarity;
  price: { coins?: number; gems?: number };
  unlockLevel: number;
  purchased: boolean;
  equipped: boolean;
  largePrint: boolean;
  highContrast: boolean;
  style: TileSetStyle;
}

// ─── Player Types ─────────────────────────────────────────

export interface PlayerProfile {
  id: string;
  name: string;
  avatarId: string;
  country: string;
  level: number;
  xp: number;
  coins: number;
  gems: number;
  hintTokens: number;
  shuffleTokens: number;
  stars: number;
  /** Daily login / daily-challenge streak (see useRewardStore). */
  currentStreak: number;
  bestStreak: number;
  /** Consecutive game WINS — a distinct streak from the daily login one above. */
  winStreak: number;
  bestWinStreak: number;
  boardsPlayed: number;
  boardsCleared: number;
  totalPairsMatched: number;
  bestTime: number | null;
  highestScore: number;
  highestCombo: number;
  favoriteLayout: string | null;
  equippedThemeId: string;
  equippedTileSetId: string;
  tutorialCompleted: boolean;
  onboardingCompleted: boolean;
  createdAt: number;
  lastPlayedAt: number | null;
}

// ─── Adventure Types ──────────────────────────────────────

export interface AdventureRegion {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  levels: AdventureLevel[];
  unlocked: boolean;
  completed: boolean;
  starsEarned: number;
  totalStars: number;
  rewardChest: RewardChest | null;
}

export interface AdventureLevel {
  id: string;
  regionId: string;
  index: number;
  name: string;
  layoutId: string;
  objectives: ChallengeObjective[];
  stars: number;
  completed: boolean;
  unlocked: boolean;
  isBoss: boolean;
  bestScore: number;
  bestTime: number | null;
  lockedMessage?: string;
}

// ─── Challenge Types ──────────────────────────────────────

export interface ChallengeObjective {
  type: ChallengeType;
  target?: number;
  description: string;
  completed?: boolean;
}

export type ChallengeType =
  | 'clear-board'
  | 'under-time'
  | 'no-hints'
  | 'no-shuffle'
  | 'no-undo'
  | 'target-score'
  | 'maintain-combo'
  | 'flowers-first'
  | 'seasons-last'
  | 'remove-category'
  | 'limited-shuffles'
  | 'one-mistake'
  | 'special-region';

// ─── Daily Challenge Types ────────────────────────────────

export interface DailyChallenge {
  date: string;
  layoutId: string;
  seed: number;
  difficulty: LayoutDifficulty;
  objectives: ChallengeObjective[];
  reward: Reward;
  completed: boolean;
  bestScore: number;
  bestTime: number | null;
}

// ─── Leaderboard Types ────────────────────────────────────

export interface LeaderboardEntry {
  rank: number;
  playerName: string;
  avatarId: string;
  country: string;
  level: number;
  score: number;
  time?: number;
  streak?: number;
  isCurrentPlayer: boolean;
}

export type LeaderboardCategory =
  | 'global-score'
  | 'country-score'
  | 'friends'
  | 'weekly-score'
  | 'daily-challenge'
  | 'fastest-time'
  | 'most-boards'
  | 'highest-combo'
  | 'longest-streak';

// ─── Settings Types ───────────────────────────────────────

export interface Settings {
  musicVolume: number;
  soundVolume: number;
  hapticFeedback: boolean;
  tileAnimationSpeed: 'slow' | 'normal' | 'fast';
  reducedMotion: boolean;
  highContrast: boolean;
  largeTileSymbols: boolean;
  autoFitBoard: boolean;
  pinchZoom: boolean;
  doubleTapBehavior: 'quick-match' | 'zoom-reset';
  hintConfirmation: boolean;
  shuffleConfirmation: boolean;
  showBlockedReason: boolean;
  showAvailableGlow: boolean;
  leftHandedControls: boolean;
  graphicsQuality: 'low' | 'medium' | 'high';
  notifications: boolean;
  language: string;
}

// ─── Statistics Types ─────────────────────────────────────

export interface GameStatistics {
  gamesPlayed: number;
  gamesCleared: number;
  completionRate: number;
  totalPairsMatched: number;
  averageCompletionTimeMs: number;
  bestTimeMs: number | null;
  averageHintsUsed: number;
  averageShufflesUsed: number;
  highestCombo: number;
  noHintWins: number;
  noShuffleWins: number;
  dailyChallengesCompleted: number;
  favoriteLayout: string | null;
  scoreHistory: { date: string; score: number }[];
  completionHistory: { date: string; cleared: boolean }[];
  modeStats: Record<GameMode, { played: number; cleared: number }>;
}

export interface MatchHistory {
  date: string;
  mode: GameMode;
  layoutId: string;
  layoutName: string;
  score: number;
  timeMs: number;
  cleared: boolean;
  pairsMatched: number;
  highestCombo: number;
  hintsUsed: number;
  shufflesUsed: number;
}

// ─── UI Types ─────────────────────────────────────────────

export interface ToastData {
  id: string;
  message: string;
  type: 'success' | 'info' | 'warning' | 'error';
  durationMs: number;
}

export interface ConfirmationDialogData {
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  destructive?: boolean;
}

// ─── Persistence Types ────────────────────────────────────

export interface SaveData {
  version: number;
  player: PlayerProfile;
  settings: Settings;
  statistics: GameStatistics;
  matchHistory: MatchHistory[];
  themes: Theme[];
  tileSets: TileSet[];
  missions: Mission[];
  achievements: Achievement[];
  adventureRegions: AdventureRegion[];
  dailyChallenges: DailyChallenge[];
  dailyStreak: number;
  lastDailyDate: string;
  dailyRewardsClaimed: string[];
  loginStreak: number;
  lastLoginDate: string;
  activeGame: GameSession | null;
  tutorialCompleted: boolean;
  onboardingCompleted: boolean;
}

export const CURRENT_SAVE_VERSION = 1;

// ─── Event Types ──────────────────────────────────────────

export interface GameEvent {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  layoutId: string;
  objectives: ChallengeObjective[];
  rewards: Reward;
  completed: boolean;
}

// ─── Notification Types ───────────────────────────────────

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'reward' | 'mission' | 'achievement' | 'daily' | 'event' | 'system';
  read: boolean;
  createdAt: number;
  action?: { label: string; route: string };
}
