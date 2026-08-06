import type { PlayerProfile } from '@/types';

export interface AvatarOption {
  id: string;
  label: string;
  emoji: string;
}

export interface CountryOption {
  code: string;
  name: string;
  flag: string;
}

/**
 * Avatar choices available when creating or editing a player profile.
 */
export const defaultAvatars: AvatarOption[] = [
  { id: 'panda', label: 'Panda', emoji: '🐼' },
  { id: 'fox', label: 'Fox', emoji: '🦊' },
  { id: 'cat', label: 'Cat', emoji: '🐱' },
  { id: 'owl', label: 'Owl', emoji: '🦉' },
  { id: 'tiger', label: 'Tiger', emoji: '🐯' },
  { id: 'penguin', label: 'Penguin', emoji: '🐧' },
  { id: 'koala', label: 'Koala', emoji: '🐨' },
  { id: 'lion', label: 'Lion', emoji: '🦁' },
  { id: 'frog', label: 'Frog', emoji: '🐸' },
  { id: 'rabbit', label: 'Rabbit', emoji: '🐰' },
  { id: 'monkey', label: 'Monkey', emoji: '🐵' },
  { id: 'unicorn', label: 'Unicorn', emoji: '🦄' },
  { id: 'dog', label: 'Dog', emoji: '🐶' },
  { id: 'bear', label: 'Bear', emoji: '🐻' },
];

const AVATAR_EMOJI: Record<string, string> = Object.fromEntries(
  defaultAvatars.map((avatar) => [avatar.id, avatar.emoji]),
);

/** Emoji for an avatar id, falling back to the panda. */
export function getAvatarEmoji(avatarId: string): string {
  return AVATAR_EMOJI[avatarId] ?? '🐼';
}

/**
 * Country options shown in the profile editor.
 */
export const defaultCountries: CountryOption[] = [
  { code: 'US', name: 'United States', flag: '🇺🇸' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵' },
  { code: 'CN', name: 'China', flag: '🇨🇳' },
  { code: 'IN', name: 'India', flag: '🇮🇳' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪' },
  { code: 'FR', name: 'France', flag: '🇫🇷' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪' },
  { code: 'NO', name: 'Norway', flag: '🇳🇴' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱' },
  { code: 'RU', name: 'Russia', flag: '🇷🇺' },
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
  { code: 'KE', name: 'Kenya', flag: '🇰🇪' },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭' },
  { code: 'GR', name: 'Greece', flag: '🇬🇷' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹' },
  { code: 'CH', name: 'Switzerland', flag: '🇨🇭' },
  { code: 'AT', name: 'Austria', flag: '🇦🇹' },
  { code: 'BE', name: 'Belgium', flag: '🇧🇪' },
  { code: 'DK', name: 'Denmark', flag: '🇩🇰' },
  { code: 'FI', name: 'Finland', flag: '🇫🇮' },
  { code: 'IE', name: 'Ireland', flag: '🇮🇪' },
  { code: 'IL', name: 'Israel', flag: '🇮🇱' },
  { code: 'NZ', name: 'New Zealand', flag: '🇳🇿' },
];

/**
 * Starting profile for a brand new player.
 */
export function createDefaultPlayer(): PlayerProfile {
  return {
    id: 'player-1',
    name: 'Player',
    avatarId: 'panda',
    country: 'US',
    level: 1,
    xp: 0,
    coins: 500,
    gems: 20,
    hintTokens: 3,
    shuffleTokens: 3,
    stars: 0,
    currentStreak: 0,
    bestStreak: 0,
    winStreak: 0,
    bestWinStreak: 0,
    boardsPlayed: 0,
    boardsCleared: 0,
    totalPairsMatched: 0,
    bestTime: null,
    highestScore: 0,
    highestCombo: 0,
    favoriteLayout: null,
    equippedThemeId: 'classic',
    equippedTileSetId: 'classic-ivory',
    tutorialCompleted: false,
    onboardingCompleted: false,
    createdAt: Date.now(),
    lastPlayedAt: null,
  };
}
