import React, { useEffect, useCallback, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { useGameStore } from '@/stores/useGameStore';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useGameTimer } from '@/hooks/useGameTimer';
import { useSound } from '@/hooks/useSound';
import { useHaptics } from '@/hooks/useHaptics';
import { MahjongBoard } from '@/components/game/MahjongBoard';
import { BoardViewport } from '@/components/game/BoardViewport';
import { GameToolbar } from '@/components/game/GameToolbar';
import { PauseModal } from '@/components/modals/PauseModal';
import { NoMovesModal } from '@/components/modals/NoMovesModal';
import { WinModal } from '@/components/modals/WinModal';
import { getDailyChallengeForDate } from '@/engine/daily';
import { getRandomLayout } from '@/data/layouts';
import { buildGameConfig } from '@/utils/gameConfig';
import type { GameMode } from '@/types';
import styles from './GamePage.module.css';

export const GamePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    session, config, selectedTileId, hintHighlight, isActive,
    startGame, pauseGame, resumeGame, selectTile, deselectTile,
    useHint, useShuffle, undoLastMove, endGame, resetGame,
  } = useGameStore();

  const settings = useSettingsStore(s => s.settings);
  const sound = useSound();
  const haptics = useHaptics();

  const [showPause, setShowPause] = useState(false);
  const [showWin, setShowWin] = useState(false);
  const [showNoMoves, setShowNoMoves] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  /** Centered combo popup shown during a match streak. */
  const [comboBanner, setComboBanner] = useState<{
    label: string;
    multiplier: number;
    at: number;
  } | null>(null);

  // Track previous state to detect changes
  const prevPairsRef = useRef(0);
  const prevComboRef = useRef(0);
  const prevStatusRef = useRef(session?.status);

  // Start game on mount
  useEffect(() => {
    if (gameStarted) return;
    const store = useGameStore.getState();

    // A game is already in progress (resumed from the lobby, or started by
    // the layout select page) — keep it instead of starting a new one.
    if (store.isActive && store.session) {
      // After a reload only the session is hydrated; rebuild the config so
      // hint/shuffle limits and the timer behave correctly.
      if (!store.config) {
        const active = store.session;
        useGameStore.setState({
          config: buildGameConfig(active.mode, active.layoutId, active.seed),
        });
      }
      setGameStarted(true);
      return;
    }

    const mode = (searchParams.get('mode') || 'classic') as GameMode;
    const layoutParam = searchParams.get('layout');
    let layoutId = layoutParam || 'beginner-flat';
    let seed = searchParams.get('seed') ? Number(searchParams.get('seed')) : undefined;

    if (mode === 'quick-play' && !layoutParam) {
      // Quick Play drops straight into a random layout.
      layoutId = getRandomLayout().id;
    } else if (mode === 'daily-challenge') {
      // Daily challenges are deterministic per calendar day (same for everyone).
      const challenge = getDailyChallengeForDate(new Date());
      layoutId = layoutParam || challenge.layoutId;
      seed = seed ?? challenge.seed;
    }

    startGame({
      mode,
      layoutId,
      seed,
      shufflesAllowed: mode === 'zen' ? 999 : mode === 'limited-shuffle' ? 3 : 2,
      hintsAllowed: mode === 'zen' ? 999 : 3,
      timeLimitMs: mode === 'time-attack' ? 300000 : 0,
      timedScore: mode === 'time-attack' || mode === 'classic',
      useTimer: mode !== 'zen',
      bonusObjectives: [],
    });
    setGameStarted(true);
  }, [gameStarted, searchParams, startGame]);

  // Timer
  const timer = useGameTimer(isActive && session?.status === 'playing', session?.elapsedMs || 0);

  // Sync timer to store periodically
  useEffect(() => {
    if (isActive && session?.status === 'playing') {
      useGameStore.getState().updateTimer(timer.elapsedMs);
    }
  }, [timer.elapsedMs, isActive, session?.status]);

  // Detect pair matches and status changes
  useEffect(() => {
    if (!session) return;
    const pairs = session.pairsMatched;
    const combo = session.combo?.count || 0;
    const status = session.status;

    if (pairs > prevPairsRef.current && prevPairsRef.current > 0) {
      sound.playTileMatch();
      haptics.success();
      if (combo > 1) {
        sound.playCombo(Math.min(combo, 5));
        haptics.combo(Math.min(combo, 3));
        if (session.combo?.label) {
          setComboBanner({
            label: session.combo.label,
            multiplier: session.combo.multiplier,
            at: Date.now(),
          });
        }
      }
    }

    if (status !== prevStatusRef.current) {
      if (status === 'won') {
        setShowWin(true);
        sound.playWin();
        haptics.win();
      } else if (status === 'no-moves') {
        setShowNoMoves(true);
        sound.playInvalid();
      }
    }

    prevPairsRef.current = pairs;
    prevComboRef.current = combo;
    prevStatusRef.current = status;
  }, [session?.pairsMatched, session?.combo?.count, session?.status, sound, haptics]);

  // Auto-dismiss the combo banner after a short celebration.
  useEffect(() => {
    if (!comboBanner) return;
    const timeout = window.setTimeout(() => setComboBanner(null), 1500);
    return () => window.clearTimeout(timeout);
  }, [comboBanner]);

  // Flag an unwinnable starting board so the no-moves modal can offer a shuffle.
  useEffect(() => {
    const current = useGameStore.getState();
    if (
      current.session &&
      current.session.status === 'playing' &&
      current.session.pairsMatched === 0 &&
      current.session.moveHistory.length === 0
    ) {
      current.checkNoMoves();
    }
  }, [session?.id]);

  const handleTileClick = useCallback((tileId: string) => {
    if (!session || session.status !== 'playing') return;

    const wasSelected = selectedTileId;
    selectTile(tileId);

    // After selectTile, check what happened
    const newState = useGameStore.getState();
    if (newState.selectedTileId === tileId && tileId !== wasSelected) {
      sound.playTileSelect();
      haptics.selection();
    }
  }, [selectTile, sound, haptics, session?.status, selectedTileId]);

  const handleHint = useCallback(() => {
    const result = useHint();
    if (result) {
      sound.playHint();
      haptics.medium();
    }
  }, [useHint, sound, haptics]);

  const handleShuffle = useCallback(() => {
    const ok = useShuffle();
    if (ok) {
      sound.playShuffle();
      haptics.heavy();
      setShowNoMoves(false);
    }
  }, [useShuffle, sound, haptics]);

  const handleUndo = useCallback(() => {
    const ok = undoLastMove();
    if (ok) {
      sound.playUndo();
      haptics.light();
    }
  }, [undoLastMove, sound, haptics]);

  const handlePause = useCallback(() => {
    pauseGame();
    setShowPause(true);
  }, [pauseGame]);

  const handleResume = useCallback(() => {
    resumeGame();
    setShowPause(false);
  }, [resumeGame]);

  const handleRestart = useCallback(() => {
    setShowPause(false);
    setShowWin(false);
    setShowNoMoves(false);
    setComboBanner(null);
    resetGame();
    setGameStarted(false);
  }, [resetGame]);

  const handleQuit = useCallback(() => {
    endGame('abandoned');
    navigate('/lobby', { replace: true });
  }, [endGame, navigate]);

  const handleWinContinue = useCallback(() => {
    endGame('won');
    navigate('/results', { replace: true });
  }, [endGame, navigate]);

  if (!session || !config) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#0d1f17' }}>
        <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.6)' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>🀄</div>
          <div style={{ fontSize: '1rem' }}>Setting up game...</div>
        </div>
      </div>
    );
  }

  const remainingPairs = session.totalPairs - session.pairsMatched;

  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      background: '#0d1f17',
      height: '100dvh',
      overflow: 'hidden',
    }}>
      {/* Back / Pause button */}
      <div style={{
        position: 'absolute',
        top: 'max(var(--safe-area-top), 8px)',
        left: 8,
        zIndex: 100,
      }}>
        <button
          onClick={handlePause}
          style={{
            width: 44, height: 44,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: '50%',
            background: 'rgba(0,0,0,0.4)',
            color: 'white',
            backdropFilter: 'blur(8px)',
            border: '1px solid rgba(255,255,255,0.15)',
          }}
          aria-label="Pause"
        >
          <ArrowLeft size={22} />
        </button>
      </div>

      <GameToolbar
        score={session.score}
        elapsedMs={timer.elapsedMs}
        pairsRemaining={remainingPairs}
        totalPairs={session.totalPairs}
        hintsRemaining={config.hintsAllowed - session.hintsUsed}
        shufflesRemaining={config.shufflesAllowed - session.shufflesUsed}
        canUndo={session.moveHistory.length > 0}
        comboLabel={session.combo.label}
        onPause={handlePause}
        onHint={handleHint}
        onShuffle={handleShuffle}
        onUndo={handleUndo}
      />

      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <BoardViewport>
          <MahjongBoard
            tiles={session.tiles}
            selectedTileId={selectedTileId}
            hintHighlight={hintHighlight}
            onTileClick={handleTileClick}
            scale={1}
            offsetX={0}
            offsetY={0}
            largePrint={settings.largeTileSymbols}
            highContrast={settings.highContrast}
            reducedMotion={settings.reducedMotion}
            showAvailableGlow={settings.showAvailableGlow}
          />
        </BoardViewport>

        {/* ── Combo celebration (centered, animated) ──────── */}
        <div className={styles.comboLayer} aria-live="polite">
          <AnimatePresence>
            {comboBanner && (
              <motion.div
                key={comboBanner.at}
                className={styles.comboBanner}
                initial={{ opacity: 0, scale: 0.4, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.7, y: -24 }}
                transition={{ type: 'spring', damping: 16, stiffness: 340 }}
              >
                <span className={styles.comboLabel}>{comboBanner.label}</span>
                <span className={styles.comboMultiplier}>
                  ×{comboBanner.multiplier}
                </span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <PauseModal
        open={showPause}
        onResume={handleResume}
        onRestart={handleRestart}
        onQuit={handleQuit}
        settings={settings}
        onUpdateSettings={(patch) => useSettingsStore.getState().updateSettings(patch)}
      />

      <NoMovesModal
        open={showNoMoves}
        onShuffle={handleShuffle}
        onUndo={handleUndo}
        onRestart={handleRestart}
        shufflesRemaining={config.shufflesAllowed - session.shufflesUsed}
        canUndo={session.moveHistory.length > 0}
      />

      <WinModal
        open={showWin}
        session={session}
        config={config}
        onReplay={handleRestart}
        onLobby={handleWinContinue}
      />
    </div>
  );
};

export default GamePage;
