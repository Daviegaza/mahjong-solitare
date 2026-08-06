import React, { useEffect, useCallback, useState, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Flower2, Zap } from 'lucide-react';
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
import {
  BLOOM_PAIR_INTERVAL,
  calculateBloomBonus,
} from '@/engine/scoring';
import { getRandomLayout } from '@/data/layouts';
import { buildGameConfig } from '@/utils/gameConfig';
import { SCORING } from '@/constants';
import gardenArt from '@/assets/moonlit-jade-garden.webp';
import type { GameMode } from '@/types';
import styles from './GamePage.module.css';

const COACH_SEEN_KEY = 'mahjong-solitaire:match-coach-seen';
const BURST_PARTICLES = Array.from({ length: 14 }, (_, index) => index);
const MATCH_MESSAGES = ['Perfect pair!', 'Beautiful match!', 'Keep the flow!', 'Sharp eyes!'];

interface MatchBurst {
  id: number;
  message: string;
  points: number;
  comboCount: number;
  comboMultiplier: number;
  bloomBonus: number;
  isBloom: boolean;
}

function getMatchMessage(
  pairsMatched: number,
  remainingPairs: number,
  comboCount: number,
  isBloom: boolean,
  comboLabel: string,
): string {
  if (remainingPairs === 0) return 'Garden complete!';
  if (isBloom) return 'Lotus Bloom!';
  if (remainingPairs <= 3) return 'Almost there!';
  if (comboCount >= 3 && comboLabel) return comboLabel;
  if (pairsMatched === 1) return 'First pair!';
  return MATCH_MESSAGES[(pairsMatched - 1) % MATCH_MESSAGES.length];
}

export const GamePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const {
    session, config, selectedTileId, hintHighlight, isActive,
    startGame, pauseGame, resumeGame, selectTile,
    useHint: triggerHint, useShuffle: triggerShuffle, undoLastMove, endGame, resetGame,
  } = useGameStore();

  const settings = useSettingsStore(s => s.settings);
  const sound = useSound();
  const haptics = useHaptics();

  const [showPause, setShowPause] = useState(false);
  const [showWin, setShowWin] = useState(false);
  const [showNoMoves, setShowNoMoves] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [matchBurst, setMatchBurst] = useState<MatchBurst | null>(null);
  const [nudge, setNudge] = useState('');
  const [flowNow, setFlowNow] = useState(() => Date.now());
  const [showCoach, setShowCoach] = useState(
    () => typeof window !== 'undefined' && window.localStorage.getItem(COACH_SEEN_KEY) !== 'true',
  );

  const prevSessionIdRef = useRef<string | null>(session?.id ?? null);
  const prevPairsRef = useRef(session?.pairsMatched ?? 0);
  const prevScoreRef = useRef(session?.score ?? 0);
  const prevStatusRef = useRef(session?.status);
  const burstTimerRef = useRef<number | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (gameStarted) return;
    const store = useGameStore.getState();

    if (store.isActive && store.session) {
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
      layoutId = getRandomLayout().id;
    } else if (mode === 'daily-challenge') {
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

  const timer = useGameTimer(isActive && session?.status === 'playing', session?.elapsedMs || 0);

  useEffect(() => {
    if (isActive && session?.status === 'playing') {
      useGameStore.getState().updateTimer(timer.elapsedMs);
    }
  }, [timer.elapsedMs, isActive, session?.status]);

  useEffect(() => {
    if (
      !session ||
      session.status !== 'playing' ||
      session.combo.count <= 1 ||
      session.combo.lastMatchTime <= 0
    ) return;

    let interval = 0;
    const tick = () => {
      const now = Date.now();
      setFlowNow(now);
      if (now - session.combo.lastMatchTime >= SCORING.COMBO_TIME_WINDOW_MS) {
        window.clearInterval(interval);
      }
    };
    tick();
    interval = window.setInterval(tick, 100);
    return () => window.clearInterval(interval);
  }, [session, session?.combo.count, session?.combo.lastMatchTime, session?.status]);

  useEffect(() => {
    if (!session) return;

    if (prevSessionIdRef.current !== session.id) {
      prevSessionIdRef.current = session.id;
      prevPairsRef.current = session.pairsMatched;
      prevScoreRef.current = session.score;
      prevStatusRef.current = session.status;
      setMatchBurst(null);
      return;
    }

    const pairs = session.pairsMatched;
    const combo = session.combo?.count || 0;
    const status = session.status;

    if (pairs > prevPairsRef.current) {
      const points = Math.max(0, session.score - prevScoreRef.current);
      const remainingPairs = Math.max(0, session.totalPairs - pairs);
      const bloomBonus = calculateBloomBonus(pairs, session.difficultyMultiplier);
      const isBloom = bloomBonus > 0;

      sound.playTileMatch();
      haptics.success();

      if (isBloom) {
        sound.playReward();
        haptics.combo(3);
      } else if (combo > 1) {
        sound.playCombo(Math.min(combo, 5));
        haptics.combo(Math.min(combo, 3));
      }

      setMatchBurst({
        id: Date.now(),
        message: getMatchMessage(
          pairs,
          remainingPairs,
          combo,
          isBloom,
          session.combo?.label || '',
        ),
        points,
        comboCount: combo,
        comboMultiplier: session.combo?.multiplier || 1,
        bloomBonus,
        isBloom,
      });
      setFlowNow(Date.now());

      if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
      burstTimerRef.current = window.setTimeout(
        () => setMatchBurst(null),
        isBloom ? 2100 : 1250,
      );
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
    prevScoreRef.current = session.score;
    prevStatusRef.current = status;
  }, [
    session,
    session?.id,
    session?.pairsMatched,
    session?.score,
    session?.combo?.count,
    session?.combo?.multiplier,
    session?.status,
    session?.difficultyMultiplier,
    sound,
    haptics,
  ]);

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

  useEffect(() => () => {
    if (burstTimerRef.current) window.clearTimeout(burstTimerRef.current);
    if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
  }, []);

  const dismissCoach = useCallback(() => {
    if (!showCoach) return;
    setShowCoach(false);
    try {
      window.localStorage.setItem(COACH_SEEN_KEY, 'true');
    } catch {
      // The hint is non-essential when storage is unavailable.
    }
  }, [showCoach]);

  const showMismatchNudge = useCallback(() => {
    sound.playMismatch();
    haptics.light();
    setNudge('Those symbols differ — your new tile is ready to match');
    if (nudgeTimerRef.current) window.clearTimeout(nudgeTimerRef.current);
    nudgeTimerRef.current = window.setTimeout(() => setNudge(''), 1400);
  }, [sound, haptics]);

  const handleTileClick = useCallback((tileId: string) => {
    if (!session || session.status !== 'playing') return;

    const wasSelected = selectedTileId;
    const result = selectTile(tileId);
    dismissCoach();

    const newState = useGameStore.getState();
    if (result.invalid) {
      showMismatchNudge();
    } else if (newState.selectedTileId === tileId && tileId !== wasSelected) {
      sound.playTileSelect();
      haptics.selection();
    }
  }, [
    selectTile,
    sound,
    haptics,
    session,
    selectedTileId,
    dismissCoach,
    showMismatchNudge,
  ]);

  const handleHint = useCallback(() => {
    const result = triggerHint();
    if (result) {
      dismissCoach();
      sound.playHint();
      haptics.medium();
    }
  }, [triggerHint, sound, haptics, dismissCoach]);

  const handleShuffle = useCallback(() => {
    const ok = triggerShuffle();
    if (ok) {
      sound.playShuffle();
      haptics.heavy();
      setShowNoMoves(false);
    }
  }, [triggerShuffle, sound, haptics]);

  const handleUndo = useCallback(() => {
    const ok = undoLastMove();
    if (ok) {
      sound.playUndo();
      haptics.light();
      setMatchBurst(null);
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
    setMatchBurst(null);
    setNudge('');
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
      <div className={styles.loading}>
        <div>
          <span aria-hidden="true">🀄</span>
          <p>Preparing your garden...</p>
        </div>
      </div>
    );
  }

  const remainingPairs = session.totalPairs - session.pairsMatched;
  const comboElapsed = Math.max(0, flowNow - session.combo.lastMatchTime);
  const comboTimeLeftPercent = session.combo.count > 1
    ? Math.max(0, 100 - (comboElapsed / SCORING.COMBO_TIME_WINDOW_MS) * 100)
    : 0;
  const activeComboCount = comboTimeLeftPercent > 0 ? session.combo.count : 0;
  const bloomRemainder = session.pairsMatched % BLOOM_PAIR_INTERVAL;
  const bloomFilled = matchBurst?.isBloom ? BLOOM_PAIR_INTERVAL : bloomRemainder;
  const pairsToBloom = BLOOM_PAIR_INTERVAL - bloomRemainder;
  const finalStretch = remainingPairs <= Math.min(3, pairsToBloom);
  const runProgress = Math.round(
    (session.pairsMatched / Math.max(session.totalPairs, 1)) * 100,
  );

  return (
    <div
      className={`${styles.page} ${matchBurst?.isBloom ? styles.pageBloom : ''}`}
      style={{
        '--game-art': `url(${gardenArt})`,
        '--run-progress': `${runProgress}%`,
      } as React.CSSProperties}
    >
      <GameToolbar
        score={session.score}
        elapsedMs={timer.elapsedMs}
        pairsRemaining={remainingPairs}
        totalPairs={session.totalPairs}
        hintsRemaining={config.hintsAllowed - session.hintsUsed}
        shufflesRemaining={config.shufflesAllowed - session.shufflesUsed}
        canUndo={session.moveHistory.length > 0}
        comboLabel={session.combo.label}
        comboCount={activeComboCount}
        comboMultiplier={session.combo.multiplier}
        comboTimeLeftPercent={comboTimeLeftPercent}
        pairsToBloom={pairsToBloom}
        bloomFilled={bloomFilled}
        finalStretch={finalStretch}
        showCoach={showCoach && session.pairsMatched === 0 && !selectedTileId}
        onPause={handlePause}
        onHint={handleHint}
        onShuffle={handleShuffle}
        onUndo={handleUndo}
      />

      <div className={styles.boardArea}>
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


        <div className={styles.feedbackLayer} aria-live="polite">
          <AnimatePresence>
            {matchBurst && (
              <motion.div
                key={matchBurst.id}
                className={`${styles.matchBurst} ${matchBurst.isBloom ? styles.bloomBurst : ''}`}
                initial={{ opacity: 0, scale: 0.35, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.72, y: -35 }}
                transition={{ type: 'spring', damping: 15, stiffness: 320 }}
              >
                <div className={styles.particleRing} aria-hidden="true">
                  {BURST_PARTICLES.map((particle) => (
                    <span
                      key={particle}
                      style={{
                        '--particle-angle': `${particle * (360 / BURST_PARTICLES.length)}deg`,
                        '--particle-distance': `${68 + (particle % 3) * 15}px`,
                        '--particle-delay': `${(particle % 4) * 35}ms`,
                      } as React.CSSProperties}
                    />
                  ))}
                </div>
                <span className={styles.burstIcon}>
                  {matchBurst.isBloom ? <Flower2 size={31} /> : <Zap size={25} fill="currentColor" />}
                </span>
                <strong>{matchBurst.message}</strong>
                <span className={styles.burstPoints}>+{matchBurst.points.toLocaleString()}</span>
                <small>
                  {matchBurst.isBloom
                    ? `Includes +${matchBurst.bloomBonus} Bloom bonus`
                    : matchBurst.comboCount > 1
                      ? `x${matchBurst.comboCount} chain · ${matchBurst.comboMultiplier}x score`
                      : 'Build another match within 5 seconds'}
                </small>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {nudge && (
            <motion.div
              className={styles.nudge}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
            >
              {nudge}
            </motion.div>
          )}
        </AnimatePresence>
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
