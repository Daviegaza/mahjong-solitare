import React, { Suspense, lazy, useCallback } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BottomNavigation } from '@/components/navigation/BottomNavigation';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { SplashScreen } from '@/pages/SplashScreen';
import { usePlayerStore } from '@/stores/playerStore';
import { loadData } from '@/engine/persistence';

// Lazy-loaded pages
const OnboardingPage = lazy(() => import('@/pages/OnboardingPage').then(m => ({ default: m.OnboardingPage })));
const ProfileSetupPage = lazy(() => import('@/pages/ProfileSetupPage').then(m => ({ default: m.ProfileSetupPage })));
const LobbyPage = lazy(() => import('@/pages/LobbyPage').then(m => ({ default: m.LobbyPage })));
const ModeSelectPage = lazy(() => import('@/pages/ModeSelectPage').then(m => ({ default: m.ModeSelectPage })));
const LayoutSelectPage = lazy(() => import('@/pages/LayoutSelectPage').then(m => ({ default: m.LayoutSelectPage })));
const GamePage = lazy(() => import('@/pages/GamePage').then(m => ({ default: m.GamePage })));
const ResultsPage = lazy(() => import('@/pages/ResultsPage').then(m => ({ default: m.ResultsPage })));
const DailyChallengePage = lazy(() => import('@/pages/DailyChallengePage').then(m => ({ default: m.DailyChallengePage })));
const AdventurePage = lazy(() => import('@/pages/AdventurePage').then(m => ({ default: m.AdventurePage })));
const MissionsPage = lazy(() => import('@/pages/MissionsPage').then(m => ({ default: m.MissionsPage })));
const AchievementsPage = lazy(() => import('@/pages/AchievementsPage').then(m => ({ default: m.AchievementsPage })));
const LeaderboardPage = lazy(() => import('@/pages/LeaderboardPage').then(m => ({ default: m.LeaderboardPage })));
const ThemesPage = lazy(() => import('@/pages/ThemesPage').then(m => ({ default: m.ThemesPage })));
const TileSetsPage = lazy(() => import('@/pages/TileSetsPage').then(m => ({ default: m.TileSetsPage })));
const RewardsPage = lazy(() => import('@/pages/RewardsPage').then(m => ({ default: m.RewardsPage })));
const ProfilePage = lazy(() => import('@/pages/ProfilePage').then(m => ({ default: m.ProfilePage })));
const StatisticsPage = lazy(() => import('@/pages/StatisticsPage').then(m => ({ default: m.StatisticsPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const HowToPlayPage = lazy(() => import('@/pages/HowToPlayPage').then(m => ({ default: m.HowToPlayPage })));

const HIDE_NAV_PATHS = ['/game', '/onboarding', '/profile-setup'];
function shouldShowNav(pathname: string): boolean {
  if (pathname === '/') return false; // splash / first-run gate
  return !HIDE_NAV_PATHS.some(p => pathname.startsWith(p));
}

/** localStorage keys written by the player store (read-only here). */
const ONBOARDING_KEY = 'mahjong-solitaire:onboarding';
const PLAYER_KEY = 'mahjong-solitaire:player';

/** Read-only check for whether this device has already been through the intro. */
function hasOnboarded(): boolean {
  return loadData<boolean>(ONBOARDING_KEY, false) || loadData<unknown>(PLAYER_KEY, null) !== null;
}

/**
 * First-run gate on `/`: shows the splash briefly (tap to skip), then routes
 * returning players straight to the lobby and new players into onboarding →
 * profile setup → lobby.
 */
function FirstRunGate() {
  const navigate = useNavigate();
  const player = usePlayerStore(state => state.player);
  const onboardingCompleted = usePlayerStore(state => state.onboardingCompleted);

  const handleFinish = useCallback(() => {
    const returning = player !== null || onboardingCompleted || hasOnboarded();
    navigate(returning ? '/lobby' : '/onboarding', { replace: true });
  }, [navigate, onboardingCompleted, player]);

  return <SplashScreen onFinish={handleFinish} />;
}

const pageVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

function AnimatedPage({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.25, ease: 'easeOut' }}
      style={{ flex: 1, display: 'flex', flexDirection: 'column' }}
    >
      {children}
    </motion.div>
  );
}

export function App() {
  const location = useLocation();
  const showNav = shouldShowNav(location.pathname);
  return (
    <Suspense fallback={<LoadingScreen message="Loading..." />}>
      <div style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--color-bg-dark)',
      }}>
        <AnimatePresence mode="wait">
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<FirstRunGate />} />
            <Route path="/onboarding" element={<AnimatedPage><OnboardingPage /></AnimatedPage>} />
            <Route path="/profile-setup" element={<AnimatedPage><ProfileSetupPage /></AnimatedPage>} />
            <Route path="/lobby" element={<AnimatedPage><LobbyPage /></AnimatedPage>} />
            <Route path="/modes" element={<AnimatedPage><ModeSelectPage /></AnimatedPage>} />
            <Route path="/layouts" element={<AnimatedPage><LayoutSelectPage /></AnimatedPage>} />
            <Route path="/game" element={<AnimatedPage><GamePage /></AnimatedPage>} />
            <Route path="/results" element={<AnimatedPage><ResultsPage /></AnimatedPage>} />
            <Route path="/daily-challenge" element={<AnimatedPage><DailyChallengePage /></AnimatedPage>} />
            <Route path="/adventure" element={<AnimatedPage><AdventurePage /></AnimatedPage>} />
            <Route path="/missions" element={<AnimatedPage><MissionsPage /></AnimatedPage>} />
            <Route path="/achievements" element={<AnimatedPage><AchievementsPage /></AnimatedPage>} />
            <Route path="/leaderboard" element={<AnimatedPage><LeaderboardPage /></AnimatedPage>} />
            <Route path="/themes" element={<AnimatedPage><ThemesPage /></AnimatedPage>} />
            <Route path="/tile-sets" element={<AnimatedPage><TileSetsPage /></AnimatedPage>} />
            <Route path="/rewards" element={<AnimatedPage><RewardsPage /></AnimatedPage>} />
            <Route path="/profile" element={<AnimatedPage><ProfilePage /></AnimatedPage>} />
            <Route path="/statistics" element={<AnimatedPage><StatisticsPage /></AnimatedPage>} />
            <Route path="/settings" element={<AnimatedPage><SettingsPage /></AnimatedPage>} />
            <Route path="/how-to-play" element={<AnimatedPage><HowToPlayPage /></AnimatedPage>} />
          </Routes>
        </AnimatePresence>
        {showNav && <BottomNavigation />}
      </div>
    </Suspense>
  );
}
