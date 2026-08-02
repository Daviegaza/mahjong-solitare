import { useEffect, useState } from 'react';
import { useSettingsStore } from '@/stores/useSettingsStore';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Returns true when the user prefers reduced motion: either the OS-level
 * `prefers-reduced-motion` media query or the in-game setting is on.
 * Reacts to changes in both.
 */
export function useReducedMotion(): boolean {
  const [mediaPrefersReduced, setMediaPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia(REDUCED_MOTION_QUERY);
    const onChange = (event: MediaQueryListEvent) => setMediaPrefersReduced(event.matches);
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    // Fallback for older Safari.
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  const settingPrefersReduced = useSettingsStore((state) => state.reducedMotion);

  return mediaPrefersReduced || settingPrefersReduced;
}
