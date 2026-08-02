import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const TICK_INTERVAL_MS = 100;

/**
 * Game timer that accumulates elapsed time while running.
 *
 * `isRunning` is the authoritative source of truth; `start()`/`pause()` are
 * imperative overrides that take effect until the `isRunning` prop changes
 * again. `reset()` returns the timer to `initialMs` (or 0 if not provided).
 *
 * Time is measured with `performance.now()` so interval drift does not
 * accumulate.
 */
export function useGameTimer(isRunning: boolean, initialMs = 0) {
  const [elapsedMs, setElapsedMs] = useState(initialMs);

  const accumulatedRef = useRef(initialMs);
  const startTimeRef = useRef<number | null>(null);
  const runningRef = useRef(false);
  const elapsedRef = useRef(initialMs);
  const initialMsRef = useRef(initialMs);
  const overrideRef = useRef<'start' | 'pause' | null>(null);

  // Keep the timer aligned when the starting value changes (e.g. resume).
  useEffect(() => {
    initialMsRef.current = initialMs;
    if (!runningRef.current) {
      accumulatedRef.current = initialMs;
      elapsedRef.current = initialMs;
      setElapsedMs(initialMs);
    }
  }, [initialMs]);

  // Reconcile the prop-driven running state. A prop change makes the prop
  // authoritative again, clearing any imperative start/pause override.
  useEffect(() => {
    overrideRef.current = null;
    if (isRunning && !runningRef.current) {
      runningRef.current = true;
      startTimeRef.current = performance.now();
      setElapsedMs(accumulatedRef.current);
    } else if (!isRunning && runningRef.current) {
      accumulatedRef.current = elapsedRef.current;
      runningRef.current = false;
      startTimeRef.current = null;
    }
  }, [isRunning]);

  // Tick loop: recompute elapsed from the refs and mirror into state.
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (!runningRef.current || startTimeRef.current === null) return;
      const now = performance.now();
      elapsedRef.current = accumulatedRef.current + (now - startTimeRef.current);
      setElapsedMs(elapsedRef.current);
    }, TICK_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, []);

  const start = useCallback(() => {
    overrideRef.current = 'start';
    if (!runningRef.current) {
      runningRef.current = true;
      startTimeRef.current = performance.now();
      setElapsedMs(accumulatedRef.current);
    }
  }, []);

  const pause = useCallback(() => {
    overrideRef.current = 'pause';
    if (runningRef.current) {
      accumulatedRef.current = elapsedRef.current;
      runningRef.current = false;
      startTimeRef.current = null;
    }
  }, []);

  const reset = useCallback(() => {
    accumulatedRef.current = initialMsRef.current;
    elapsedRef.current = initialMsRef.current;
    setElapsedMs(initialMsRef.current);
    if (runningRef.current) {
      startTimeRef.current = performance.now();
    }
  }, []);

  const formatted = useMemo(() => {
    const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const mm = String(minutes).padStart(2, '0');
    const ss = String(seconds).padStart(2, '0');
    return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
  }, [elapsedMs]);

  return { elapsedMs, formatted, reset, start, pause };
}
