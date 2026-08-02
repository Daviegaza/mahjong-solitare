import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePlayerStore } from '@/stores/playerStore';
import { useReducedMotion } from '@/hooks';

const SPLASH_DURATION_MS = 2500;

/**
 * Premium splash screen: dark green gradient, animated mahjong tile logo,
 * gold gradient title and a loading progress bar. Auto-navigates to
 * /onboarding or /lobby depending on the player's onboarding progress.
 */
export const SplashScreen: React.FC = () => {
  const navigate = useNavigate();
  const onboardingCompleted = usePlayerStore((state) => state.onboardingCompleted);
  const reducedMotion = useReducedMotion();
  const navigatedRef = useRef(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const startedAt = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min((now - startedAt) / SPLASH_DURATION_MS, 1);
      setProgress(p);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    const timer = setTimeout(() => {
      if (navigatedRef.current) return;
      navigatedRef.current = true;
      navigate(onboardingCompleted ? '/lobby' : '/onboarding', { replace: true });
    }, SPLASH_DURATION_MS);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [navigate, onboardingCompleted]);

  const floatTransition = { duration: 6, repeat: Infinity, ease: 'easeInOut' as const };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(180deg, #0e2a1f 0%, #14503a 48%, #0b1f16 100%)',
        overflow: 'hidden',
      }}
    >
      {/* Faint decorative tiles drifting in the background */}
      <motion.span
        aria-hidden
        style={{ position: 'absolute', top: '10%', left: '10%', fontSize: 42, opacity: 0.14, filter: 'blur(1px)' }}
        animate={reducedMotion ? undefined : { y: [0, -16, 0] }}
        transition={floatTransition}
      >
        🀄
      </motion.span>
      <motion.span
        aria-hidden
        style={{ position: 'absolute', top: '18%', right: '12%', fontSize: 34, opacity: 0.12, filter: 'blur(1px)' }}
        animate={reducedMotion ? undefined : { y: [0, 12, 0] }}
        transition={{ ...floatTransition, delay: 1.2 }}
      >
        🀅
      </motion.span>
      <motion.span
        aria-hidden
        style={{ position: 'absolute', bottom: '22%', left: '16%', fontSize: 30, opacity: 0.1, filter: 'blur(1px)' }}
        animate={reducedMotion ? undefined : { y: [0, -12, 0] }}
        transition={{ ...floatTransition, delay: 2.4 }}
      >
        🀆
      </motion.span>

      {/* Mahjong tile logo */}
      <motion.div
        initial={{ scale: 0.6, opacity: 0, rotate: -10 }}
        animate={{ scale: 1, opacity: 1, rotate: 0 }}
        transition={{ type: 'spring', stiffness: 200, damping: 18 }}
        style={{
          width: 96,
          height: 112,
          borderRadius: 16,
          background: 'linear-gradient(160deg, #faf7f0 0%, #e8dcc8 100%)',
          border: '2px solid var(--color-gold)',
          boxShadow: '0 14px 34px rgba(0, 0, 0, 0.45), var(--shadow-gold)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 30,
        }}
      >
        <motion.span
          style={{ fontSize: 54, lineHeight: 1 }}
          animate={reducedMotion ? undefined : { scale: [1, 1.12, 1] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          🀄
        </motion.span>
      </motion.div>

      {/* Title */}
      <motion.h1
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.6, ease: 'easeOut' }}
        style={{
          margin: 0,
          fontSize: 'var(--font-size-5xl)',
          fontWeight: 800,
          letterSpacing: 0.5,
          textAlign: 'center',
          background: 'linear-gradient(135deg, #e0c878 0%, #c9a84c 40%, #f5e7b2 65%, #b8963c 100%)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          filter: 'drop-shadow(0 2px 8px rgba(0, 0, 0, 0.4))',
        }}
      >
        Mahjong Solitaire
      </motion.h1>

      {/* Tagline */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        style={{
          margin: '14px 0 0',
          fontSize: 'var(--font-size-base)',
          letterSpacing: 4,
          textTransform: 'uppercase',
          color: 'rgba(245, 240, 232, 0.65)',
          fontWeight: 500,
        }}
      >
        Match. Clear. Relax.
      </motion.p>

      {/* Loading progress bar */}
      <div
        style={{
          position: 'absolute',
          bottom: 'max(var(--safe-area-bottom), 48px)',
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(72%, 240px)',
        }}
      >
        <div className="progress-bar" style={{ background: 'rgba(255, 255, 255, 0.14)' }}>
          <div className="progress-bar-fill gold" style={{ width: `${Math.round(progress * 100)}%` }} />
        </div>
        <p
          style={{
            margin: '10px 0 0',
            textAlign: 'center',
            fontSize: 'var(--font-size-xs)',
            letterSpacing: 2,
            color: 'rgba(245, 240, 232, 0.5)',
          }}
        >
          LOADING…
        </p>
      </div>
    </div>
  );
};

export default SplashScreen;
