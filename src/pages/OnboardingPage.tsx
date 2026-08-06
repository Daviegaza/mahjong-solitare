import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PrimaryButton } from '@/components/common';
import { useReducedMotion } from '@/hooks';
import { usePlayerStore } from '@/stores/playerStore';
import styles from './OnboardingPage.module.css';

interface OnboardingSlide {
  icon: string;
  title: string;
  description: string;
}

const SLIDES: OnboardingSlide[] = [
  {
    icon: '🀄',
    title: 'Match Free Tiles',
    description: 'Find and tap matching pairs of tiles that have at least one open side.',
  },
  {
    icon: '🧹',
    title: 'Clear the Board',
    description: 'Remove all tiles to win. Use hints and shuffles when you are stuck.',
  },
  {
    icon: '📅',
    title: 'Daily Challenges',
    description: 'Return daily for new puzzles, earn rewards, and build your streak.',
  },
  {
    icon: '🚀',
    title: 'Ready to Play?',
    description: 'Start your Mahjong journey and become a tile master.',
  },
];

const slideVariants: Variants = {
  enter: (direction: number) => ({ x: direction > 0 ? 90 : -90, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction: number) => ({ x: direction > 0 ? -90 : 90, opacity: 0 }),
};

const SWIPE_THRESHOLD_PX = 50;

/**
 * Onboarding flow: 4 swipeable/clickable slides with a dots indicator, a
 * Skip button and a Next/Start button. Completing it records onboarding
 * progress to localStorage (player store) and routes to /profile-setup.
 */
export const OnboardingPage: React.FC = () => {
  const navigate = useNavigate();
  const completeOnboarding = usePlayerStore((state) => state.completeOnboarding);
  const reducedMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const touchStartX = useRef<number | null>(null);

  const isLast = index === SLIDES.length - 1;

  const goTo = (next: number) => {
    if (next < 0 || next >= SLIDES.length) return;
    setDirection(next > index ? 1 : -1);
    setIndex(next);
  };

  const finish = () => {
    completeOnboarding();
    navigate('/profile-setup', { replace: true });
  };

  const handleNext = () => {
    if (isLast) {
      finish();
    } else {
      goTo(index + 1);
    }
  };

  const handleTouchStart = (event: React.TouchEvent) => {
    touchStartX.current = event.touches[0].clientX;
  };

  const handleTouchEnd = (event: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const deltaX = event.changedTouches[0].clientX - touchStartX.current;
    if (deltaX < -SWIPE_THRESHOLD_PX) {
      goTo(index + 1);
    } else if (deltaX > SWIPE_THRESHOLD_PX) {
      goTo(index - 1);
    }
    touchStartX.current = null;
  };

  return (
    <div className={styles.page}>
      {/* Header: brand + skip */}
      <header className={styles.header}>
        <span className={styles.brand}>🀄 Mahjong Solitaire</span>
        <button type="button" onClick={finish} className={`${styles.skip} press-scale`}>
          Skip
        </button>
      </header>

      {/* Slide area */}
      <div className={styles.slideArea} onTouchStart={handleTouchStart} onTouchEnd={handleTouchEnd}>
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={index}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className={styles.slide}
          >
            <motion.div
              className={styles.medallion}
              animate={reducedMotion ? undefined : { scale: [1, 1.05, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <span aria-hidden="true">{SLIDES[index].icon}</span>
            </motion.div>
            <h1 className={styles.slideTitle}>{SLIDES[index].title}</h1>
            <p className={styles.slideDescription}>{SLIDES[index].description}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer: dots + controls */}
      <footer className={styles.footer}>
        <div className={styles.dots} role="tablist" aria-label="Onboarding slides">
          {SLIDES.map((slide, dotIndex) => (
            <button
              key={slide.title}
              type="button"
              role="tab"
              aria-selected={dotIndex === index}
              aria-label={`Slide ${dotIndex + 1}: ${slide.title}`}
              onClick={() => goTo(dotIndex)}
              className={`${styles.dot} ${dotIndex === index ? styles.dotActive : ''}`}
            />
          ))}
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label="Previous slide"
            className={`${styles.prev} press-scale`}
          >
            <ChevronLeft size={22} />
          </button>
          <PrimaryButton variant="gold" size="lg" fullWidth onClick={handleNext} rightIcon={<ChevronRight size={18} />}>
            {isLast ? 'Start Playing' : 'Next'}
          </PrimaryButton>
        </div>
      </footer>
    </div>
  );
};

export default OnboardingPage;
