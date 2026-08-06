import { useCallback, useEffect, useRef } from 'react';
import { HapticsService } from '@/services/haptics';
import { useSettingsStore } from '@/stores/useSettingsStore';

/**
 * Haptic feedback hook built on `HapticsService` (navigator.vibrate).
 * The service stays in sync with the settings store's `hapticFeedback`
 * preference, and any vibration still running on unmount is cancelled.
 */
export function useHaptics() {
  const hapticEnabled = useSettingsStore((state) => state.hapticFeedback);
  const enabledRef = useRef(hapticEnabled);

  useEffect(() => {
    enabledRef.current = hapticEnabled;
    HapticsService.setEnabled(hapticEnabled);
  }, [hapticEnabled]);

  useEffect(
    () => () => {
      try {
        if ('userActivation' in navigator && !navigator.userActivation.hasBeenActive) return;
        navigator.vibrate?.(0);
      } catch {
        // Ignore.
      }
    },
    [],
  );

  const light = useCallback(() => HapticsService.light(), []);
  const medium = useCallback(() => HapticsService.medium(), []);
  const heavy = useCallback(() => HapticsService.heavy(), []);
  const selection = useCallback(() => HapticsService.selection(), []);
  const success = useCallback(() => HapticsService.success(), []);
  const warning = useCallback(() => HapticsService.warning(), []);
  const error = useCallback(() => HapticsService.error(), []);
  const combo = useCallback((_level: number) => HapticsService.combo(_level), []);
  const win = useCallback(() => HapticsService.win(), []);

  return { light, medium, heavy, selection, success, warning, error, combo, win };
}
