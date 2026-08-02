import { useEffect, useMemo, useState } from 'react';

/**
 * Countdown to a target timestamp (ms since epoch). Ticks every second and
 * recomputes from `Date.now()` on each tick so interval drift is irrelevant.
 */
export function useCountdown(targetDate: number) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const diff = Math.max(0, targetDate - now);
  const totalSeconds = Math.floor(diff / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  const formatted = useMemo(() => {
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
  }, [hours, minutes, seconds]);

  return { hours, minutes, seconds, formatted, isExpired: targetDate <= now };
}
