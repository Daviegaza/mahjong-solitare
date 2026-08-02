import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Generic localStorage-backed state hook.
 *
 * The value is persisted under `key` (JSON-encoded) and kept in sync across
 * tabs via the `storage` event. `remove` clears the entry and restores the
 * default value.
 */
export function useLocalStorage<T>(
  key: string,
  defaultValue: T,
): [T, (value: T | ((prev: T) => T)) => void, () => void] {
  const [value, setValueState] = useState<T>(() => {
    if (typeof window === 'undefined') return defaultValue;
    try {
      const raw = window.localStorage.getItem(key);
      return raw !== null ? (JSON.parse(raw) as T) : defaultValue;
    } catch {
      return defaultValue;
    }
  });

  const valueRef = useRef(value);

  const setValue = useCallback(
    (updater: T | ((prev: T) => T)) => {
      const next =
        typeof updater === 'function' ? (updater as (prev: T) => T)(valueRef.current) : updater;
      valueRef.current = next;
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Storage full, private mode, or SSR: keep in-memory state only.
      }
      setValueState(next);
    },
    [key],
  );

  const remove = useCallback(() => {
    valueRef.current = defaultValue;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
    setValueState(defaultValue);
  }, [key, defaultValue]);

  // Cross-tab synchronization.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return;
      try {
        const next = event.newValue === null ? defaultValue : (JSON.parse(event.newValue) as T);
        valueRef.current = next;
        setValueState(next);
      } catch {
        valueRef.current = defaultValue;
        setValueState(defaultValue);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [key, defaultValue]);

  return [value, setValue, remove];
}
