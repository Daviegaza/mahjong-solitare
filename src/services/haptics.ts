/**
 * Haptic feedback service using navigator.vibrate.
 */

let enabled = true;

export const HapticsService = {
  setEnabled(v: boolean): void {
    enabled = v;
  },

  isEnabled(): boolean {
    return enabled;
  },

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && 'vibrate' in navigator;
  },

  vibrate(pattern: number | number[]): void {
    if (!enabled || !this.isSupported()) return;
    if ('userActivation' in navigator && !navigator.userActivation.hasBeenActive) return;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Silently fail
    }
  },

  light(): void {
    this.vibrate(10);
  },

  medium(): void {
    this.vibrate(20);
  },

  heavy(): void {
    this.vibrate(40);
  },

  selection(): void {
    this.vibrate(10);
  },

  success(): void {
    this.vibrate([20, 50, 20]);
  },

  warning(): void {
    this.vibrate([30, 50, 30]);
  },

  error(): void {
    this.vibrate([50, 100, 50, 100, 50]);
  },

  combo(level: number): void {
    const pattern: number[] = [];
    for (let i = 0; i < Math.min(level, 3); i++) {
      pattern.push(15);
      pattern.push(40);
    }
    this.vibrate(pattern);
  },

  win(): void {
    this.vibrate([30, 50, 30, 50, 30, 50, 100]);
  },
};
