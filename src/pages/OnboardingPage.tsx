import React, { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { Variants } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PrimaryButton } from '@/components/common';
import { usePlayerStore } from '@/stores/playerStore';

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
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: 'linear-gradient(180deg, #0e2a1f 0%, #14503a 52%, #0b1f16 100%)',
        color: 'var(--color-text-inverse)',
      }}
    >
      {/* Header: brand + skip */}
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: 'calc(var(--safe-area-top) + 14px) 20px 0',
        }}
      >
        <span style={{ fontSize: 'var(--font-size-sm)', fontWeight: 700, letterSpacing: 1, color: 'var(--color-gold-light)' }}>
          🀄 MAHJONG SOLITAIRE
        </span>
        <button
          type="button"
          onClick={finish}
          style={{
            fontSize: 'var(--font-size-sm)',
            fontWeight: 600,
            color: 'rgba(245, 240, 232, 0.6)',
            padding: '8px 12px',
            borderRadius: 'var(--radius-full)',
            transition: 'color var(--transition-fast)',
          }}
        >
          Skip
        </button>
      </header>

      {/* Slide area */}
      <div
        style={{ position: 'relative', flex: 1, overflow: 'hidden' }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={index}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.3, ease: 'easeOut' }}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0 32px',
            }}
          >
            <motion.div
              style={{
                width: 104,
                height: 104,
                borderRadius: 'var(--radius-full)',
                background: 'rgba(245, 240, 232, 0.08)',
                border: '2px solid rgba(201, 168, 76, 0.55)',
                boxShadow: 'var(--shadow-gold)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 48,
                marginBottom: 28,
              }}
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <span aria-hidden="true">{SLIDES[index].icon}</span>
            </motion.div>
            <h1
              style={{
                margin: 0,
                fontSize: 'var(--font-size-4xl)',
                fontWeight: 800,
                textAlign: 'center',
                color: '#f5f0e8',
              }}
            >
              {SLIDES[index].title}
            </h1>
            <p
              style={{
                margin: '14px 0 0',
                fontSize: 'var(--font-size-base)',
                lineHeight: 1.6,
                textAlign: 'center',
                color: 'rgba(245, 240, 232, 0.72)',
                maxWidth: 300,
              }}
            >
              {SLIDES[index].description}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer: dots + controls */}
      <footer
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
          padding: '0 20px calc(var(--safe-area-bottom) + 28px)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} role="tablist" aria-label="Onboarding slides">
          {SLIDES.map((slide, dotIndex) => (
            <button
              key={slide.title}
              type="button"
              role="tab"
              aria-selected={dotIndex === index}
              aria-label={`Slide ${dotIndex + 1}: ${slide.title}`}
              onClick={() => goTo(dotIndex)}
              style={{
                height: 8,
                width: dotIndex === index ? 26 : 8,
                borderRadius: 'var(--radius-full)',
                background: dotIndex === index ? 'var(--color-gold)' : 'rgba(245, 240, 232, 0.25)',
                transition: 'all var(--transition-normal)',
                padding: 0,
              }}
            />
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%', maxWidth: 420 }}>
          <button
            type="button"
            onClick={() => goTo(index - 1)}
            disabled={index === 0}
            aria-label="Previous slide"
            style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-full)',
              background: 'rgba(245, 240, 232, 0.08)',
              color: 'rgba(245, 240, 232, 0.8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              opacity: index === 0 ? 0.35 : 1,
            }}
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
