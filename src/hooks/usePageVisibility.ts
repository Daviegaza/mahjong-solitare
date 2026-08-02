import { useEffect, useRef, useState } from 'react';

/**
 * Tracks page visibility and invokes the optional callbacks when the page
 * becomes hidden or visible again. Returns the current visibility.
 */
export function usePageVisibility(onHidden?: () => void, onVisible?: () => void): boolean {
  const onHiddenRef = useRef(onHidden);
  const onVisibleRef = useRef(onVisible);

  useEffect(() => {
    onHiddenRef.current = onHidden;
  }, [onHidden]);

  useEffect(() => {
    onVisibleRef.current = onVisible;
  }, [onVisible]);

  const [isVisible, setIsVisible] = useState<boolean>(
    () => typeof document === 'undefined' || document.visibilityState !== 'hidden',
  );

  useEffect(() => {
    const handleVisibilityChange = () => {
      const visible = document.visibilityState === 'visible';
      setIsVisible(visible);
      if (visible) {
        onVisibleRef.current?.();
      } else {
        onHiddenRef.current?.();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  return isVisible;
}
