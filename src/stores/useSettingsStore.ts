// ─── Settings Store ───────────────────────────────────────────────────────────
// Zustand store for user settings. Hydrated synchronously from localStorage
// (via the engine's persistence helpers) so the first paint already reflects
// the player's saved preferences, e.g. reduced motion on the splash screen.
//
// The store keeps the full `Settings` object from `@/types` plus a small
// top-level slice (`soundVolume`, `hapticFeedback`, `reducedMotion`) that the
// hooks in `src/hooks` consume; both views stay in sync through the setters.

import { create } from 'zustand';
import type { Settings } from '@/types';
import { loadData, removeData, saveData } from '@/engine/persistence';

const SETTINGS_KEY = 'mahjong-solitaire:settings';

export const defaultSettings: Settings = {
  musicVolume: 0.7,
  soundVolume: 0.8,
  hapticFeedback: true,
  tileAnimationSpeed: 'normal',
  reducedMotion: false,
  highContrast: false,
  largeTileSymbols: false,
  autoFitBoard: true,
  pinchZoom: true,
  doubleTapBehavior: 'quick-match',
  hintConfirmation: false,
  shuffleConfirmation: false,
  showBlockedReason: true,
  showAvailableGlow: true,
  leftHandedControls: false,
  graphicsQuality: 'medium',
  notifications: true,
  language: 'en',
};

const initialSettings =
  typeof window === 'undefined'
    ? defaultSettings
    : loadData<Settings>(SETTINGS_KEY, defaultSettings);

interface SettingsStoreState {
  /** Full settings object (see `Settings` in @/types). */
  settings: Settings;
  /** Sound volume (0..1) — legacy slice kept for the sound hooks. */
  soundVolume: number;
  /** Whether haptic feedback is enabled — slice kept for the haptics hook. */
  hapticFeedback: boolean;
  /** Whether reduced motion is preferred — slice kept for the motion hooks. */
  reducedMotion: boolean;
  setSoundVolume: (volume: number) => void;
  setHapticFeedback: (enabled: boolean) => void;
  setReducedMotion: (reduced: boolean) => void;
  /** Merges a partial patch into the full settings object. */
  updateSettings: (patch: Partial<Settings>) => void;
  /** Restores factory defaults. */
  resetSettings: () => void;
}

/** Persists `settings` to localStorage and returns it. */
function persist(settings: Settings): Settings {
  saveData(SETTINGS_KEY, settings);
  return settings;
}

export const useSettingsStore = create<SettingsStoreState>()((set, get) => ({
  settings: initialSettings,
  soundVolume: initialSettings.soundVolume,
  hapticFeedback: initialSettings.hapticFeedback,
  reducedMotion: initialSettings.reducedMotion,

  setSoundVolume: (volume) => {
    const clamped = Math.min(1, Math.max(0, volume));
    set({ soundVolume: clamped, settings: persist({ ...get().settings, soundVolume: clamped }) });
  },

  setHapticFeedback: (enabled) => {
    set({
      hapticFeedback: enabled,
      settings: persist({ ...get().settings, hapticFeedback: enabled }),
    });
  },

  setReducedMotion: (reduced) => {
    set({
      reducedMotion: reduced,
      settings: persist({ ...get().settings, reducedMotion: reduced }),
    });
  },

  updateSettings: (patch) => {
    const next: Settings = { ...get().settings, ...patch };
    set({
      settings: persist(next),
      soundVolume: next.soundVolume,
      hapticFeedback: next.hapticFeedback,
      reducedMotion: next.reducedMotion,
    });
  },

  resetSettings: () => {
    removeData(SETTINGS_KEY);
    set({
      settings: defaultSettings,
      soundVolume: defaultSettings.soundVolume,
      hapticFeedback: defaultSettings.hapticFeedback,
      reducedMotion: defaultSettings.reducedMotion,
    });
  },
}));
