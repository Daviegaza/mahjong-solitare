import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePlayerStore } from '@/stores/playerStore';
import { useReducedMotion } from '@/hooks';
import styles from './SplashScreen.module.css';

/** Brief brand moment — long enough to register, short enough to never annoy. */
const SPLASH_DURATION_MS = 1200;

export interface SplashScreenProps {
  /**
   * Called instead of the default navigation when the splash finishes (or is
   * skipped by a tap). Lets a parent own the first-run routing decision.
   */
  onFinish?: () => void;
}

/**
 * Premium splash screen: deep jade gradient, animated mahjong tile logo, gold
 * gradient title and a loading bar. Auto-advances after ~1.2s and can be
 * skipped by tapping anywhere. Without an `onFinish` prop it routes to
 * /onboarding or /lobby based on the player's onboarding progress.
 */
export const SplashScreen: React.FC<SplashScreenProps> = ({ onFinish }) => {
  const navigate = useNavigate();
  const player = usePlayerStore((state) => state.player);
  const onboardingCompleted = usePlayerStore((state) => state.onboardingCompleted);
  const reducedMotion = useReducedMotion();
  const doneRef = useRef(false);
  const [progress, setProgress] = useState(0);

  const finish = useCallback(() => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (onFinish) {
      onFinish();
      return;
    }
    navigate(player !== null && onboardingCompleted ? '/lobby' : '/onboarding', { replace: true });
  }, [navigate, onFinish, onboardingCompleted, player]);

  useEffect(() => {
    const startedAt = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min((now - startedAt) / SPLASH_DURATION_MS, 1);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const timer = window.setTimeout(finish, SPLASH_DURATION_MS);

    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [finish]);

  const floatTransition = { duration: 6, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <div
      className={styles.root}
      role="button"
      tabIndex={0}
      aria-label="Skip intro"
      onClick={finish}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') finish();
      }}
    >
      <span className={styles.glow} aria-hidden="true" />

      {/* Faint decorative tiles drifting in the background */}
      <motion.span
        aria-hidden
        className={`${styles.floatingTile} ${styles.one}`}
        animate={reducedMotion ? undefined : { y: [0, -16, 0] }}
        transition={floatTransition}
      >
        🀄
      </motion.span>
      <motion.span
        aria-hidden
        className={`${styles.floatingTile} ${styles.two}`}
        animate={reducedMotion ? undefined : { y: [0, 12, 0] }}
        transition={{ ...floatTransition, delay: 1.2 }}
      >
        🀅
      </motion.span>
      <motion.span
        aria-hidden
        className={`${styles.floatingTile} ${styles.three}`}
        animate={reducedMotion ? undefined : { y: [0, -12, 0] }}
        transition={{ ...floatTransition, delay: 2.4 }}
      >
        🀆
      </motion.span>

      {/* Mahjong tile logo */}
      <motion.div
        className={styles.logoTile}
        initial={{ scale: 0.7, opacity: 0, rotate: -8 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 220, damping: 18 }}
      >
        <motion.span
          className={styles.logoGlyph}
          animate={reducedMotion ? undefined : { scale: [1, 1.1, 1] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          🀄
        </motion.span>
      </motion.div>

      <motion.h1
        className={styles.title}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14, duration: 0.4, ease: 'easeOut' }}
      >
        Mahjong Solitaire
      </motion.h1>

      <motion.p
        className={styles.tagline}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.4 }}
      >
        Match. Clear. Relax.
      </motion.p>

      <div className={styles.loader}>
        <div className={`progress-bar ${styles.loaderTrack}`}>
          <div className="progress-bar-fill gold" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <p className={styles.skipHint}>Tap to skip</p>
      </div>
    </div>
  );
};

export default SplashScreen;
