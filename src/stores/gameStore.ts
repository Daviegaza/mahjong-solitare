// ─── Game Store ───────────────────────────────────────────────────────────────
// Zustand store for the active Mahjong game: session state, selection, moves,
// undo/redo, hints, shuffles, combo/scoring and game-over flow. The active
// session is persisted through the engine's persistence helpers
// (`mahjong-solitaire:active-game`) so a game survives reloads.

import { create } from 'zustand';
import type {
  ComboState,
  GameConfig,
  GameSession,
  GameSnapshot,
  GameStatus,
  Hint,
  PlacedTile,
} from '@/types';
import {
  assignSolvableTilesToLayout,
  assignTilesToLayout,
  createPlacedTiles,
  generateTileSet,
  seededShuffle,
} from '@/engine/generation';
import { findAllValidPairs, canMatch } from '@/engine/matching';
import { isTileFree } from '@/engine/availability';
import { findBestHint } from '@/engine/hints';
import { shuffleRemainingTiles } from '@/engine/shuffle';
import {
  calculateBloomBonus,
  calculateCoinGain,
  calculateCompletionBonus,
  calculatePairScore,
  calculateXpGain,
  getComboLabel,
  getComboMultiplier,
} from '@/engine/scoring';
import { getStreakBonuses } from '@/utils/gameConfig';
import { deleteSave, loadGame, removeData, saveGame } from '@/engine/persistence';
import { LAYOUTS } from '@/data/layouts/index';
import { getLayoutMeta } from '@/data/layouts';
import { generateId } from '@/utils';
import { toDateKey } from '@/utils/format';
import { SCORING } from '@/constants';
import { calculateBoosterCashIn, usePlayerStore } from './playerStore';
import { useProgressStore } from './useProgressStore';

const ACTIVE_GAME_KEY = 'mahjong-solitaire:active-game';

/** Window (ms) within which a match extends the combo chain. */
const COMBO_WINDOW_MS = SCORING.COMBO_TIME_WINDOW_MS;

/** Cap on the number of undo snapshots kept in memory. */
const MAX_HISTORY_DEPTH = 200;

/**
 * How many random boards to try before giving up on a solvable one. A random
 * tile assignment can produce a board with no legal clearing sequence, so the
 * generator retries with fresh seeds until the engine confirms solvability.
 */
const MAX_GENERATION_ATTEMPTS = 25;

/** Compatibility alias for the legacy `{ t1, t2 }` hint pair shape. */
export interface HintPair {
  t1: string;
  t2: string;
}

/** Copy of the session used for undo/redo snapshots. */
function captureSnapshot(session: GameSession): GameSnapshot {
  return {
    tiles: session.tiles.map((placed) => ({
      ...placed,
      position: { ...placed.position },
      tile: { ...placed.tile },
    })),
    removedTileIds: [...session.removedTileIds],
    score: session.score,
    combo: { ...session.combo },
    hintsUsed: session.hintsUsed,
    shufflesUsed: session.shufflesUsed,
    undosUsed: session.undosUsed,
    pairsMatched: session.pairsMatched,
    elapsedMs: session.elapsedMs,
    status: session.status,
  };
}

function freshCombo(): ComboState {
  return { count: 0, multiplier: 1, lastMatchTime: 0, label: '' };
}

/** A session is still in progress when it is playing, paused, or stuck. */
function isPlayable(status: GameStatus): boolean {
  return status === 'playing' || status === 'paused' || status === 'no-moves';
}

/** Looks up a full layout definition (with tile positions) by id. */
function getLayoutById(layoutId: string) {
  return LAYOUTS[layoutId];
}

const initialSession = typeof window === 'undefined' ? null : loadGame();

export interface GameState {
  // ─── State ──────────────────────────────────────────────
  session: GameSession | null;
  config: GameConfig | null;
  isActive: boolean;
  /** Currently selected tile id (shared across components). */
  selectedTileId: string | null;
  /** Pair highlighted by the hint system (overrides auto-computed hints). */
  hintHighlight: { tile1Id: string; tile2Id: string } | null;
  /** Timestamp (ms) of the last matched pair; 0 when no match has happened yet. */
  comboTimer: number;

  // ─── Actions ────────────────────────────────────────────
  startGame: (config: GameConfig) => void;
  pauseGame: () => void;
  resumeGame: () => void;
  /**
   * Handles a tile click: selects/deselects, and when the clicked tile
   * matches the selection the pair is removed. Returns whether the click
   * produced a match (`matched`) or a selection switch (`invalid`).
   */
  selectTile: (tileId: string) => { matched: boolean; invalid: boolean };
  deselectTile: () => void;
  /** Removes a matching pair of free tiles (validates everything internally). */
  removePair: (tile1Id: string, tile2Id: string) => void;
  /** Undoes the last move; returns whether an undo happened. */
  undoMove: () => boolean;
  /** Redoes the last undone move; returns whether a redo happened. */
  redoMove: () => boolean;
  /** Finds and highlights the best available pair (consumes the config's hint budget). */
  useHint: () => Hint | null;
  /** Reshuffles the remaining tiles (consumes the config's shuffle budget). */
  useShuffle: () => boolean;
  /** True when no legal pair exists; flags the session as `no-moves`. */
  checkNoMoves: () => boolean;
  /** True when every tile has been removed. */
  checkWin: () => boolean;
  updateTimer: (elapsedMs: number) => void;
  /** Ends the game, applying rewards for wins/losses. */
  endGame: (status: 'won' | 'lost' | 'abandoned') => void;
  /** Restores a previously saved session (e.g. after a reload). */
  loadSession: (session: GameSession) => void;
  resetGame: () => void;

  // ─── Legacy compatibility ───────────────────────────────
  /** Alias of `undoMove` kept for compatibility. */
  undoLastMove: () => boolean;
  /** Persists the current session if a game is in progress. */
  saveCurrentGame: () => void;
  hintPair: HintPair | null;
  setHintPair: (pair: HintPair | null) => void;
}

export const useGameStore = create<GameState>()((set, get) => {
  /** Persists the session and applies a partial state update. */
  function commit(session: GameSession, patch: Partial<GameState> = {}): void {
    saveGame(session);
    set({ session, ...patch });
  }

  return {
    session: initialSession,
    config: null,
    isActive: initialSession !== null && isPlayable(initialSession.status),
    selectedTileId: null,
    hintHighlight: null,
    comboTimer: 0,
    hintPair: null,

    startGame: (config) => {
      const layout =
        LAYOUTS[config.layoutId] ??
        Object.values(LAYOUTS).find((candidate) => candidate.id === config.layoutId);
      if (!layout) {
        console.warn(`startGame: unknown layout "${config.layoutId}"`);
        return;
      }

      const tileSet = generateTileSet();
      let seed = config.seed ?? Math.floor(Math.random() * 2 ** 31);

      // Deal a provably solvable board (solvable by construction, so no
      // expensive verification loop is needed). Fall back to a plain random
      // assignment if the dealer ever gets stuck.
      const placed: PlacedTile[] =
        assignSolvableTilesToLayout(layout.positions, seed) ??
        (tileSet.length === layout.positions.length
          ? createPlacedTiles(seededShuffle(tileSet, seed), layout.positions)
          : assignTilesToLayout(layout.positions, seed));

      const session: GameSession = {
        id: generateId(),
        mode: config.mode,
        layoutId: config.layoutId,
        status: 'playing',
        startedAt: Date.now(),
        pausedAt: null,
        endedAt: null,
        elapsedMs: 0,
        score: 0,
        tiles: placed,
        removedTileIds: [],
        moveHistory: [],
        redoStack: [],
        hintsUsed: 0,
        shufflesUsed: 0,
        undosUsed: 0,
        combo: freshCombo(),
        pairsMatched: 0,
        totalPairs: Math.floor(placed.length / 2),
        difficultyMultiplier: layout.rewardMultiplier,
        seed,
      };

      // "Butler's Gift" top tier: open the board with one pair already lit up
      // (free — it does not consume the hint budget).
      const starterPair = getStreakBonuses(config.winStreak ?? 0).freeStarterPair
        ? findBestHint(placed)
        : null;

      commit(session, {
        config,
        isActive: true,
        selectedTileId: null,
        hintHighlight: starterPair
          ? { tile1Id: starterPair.tile1Id, tile2Id: starterPair.tile2Id }
          : null,
        hintPair: starterPair ? { t1: starterPair.tile1Id, t2: starterPair.tile2Id } : null,
        comboTimer: 0,
      });
    },

    pauseGame: () => {
      const { session } = get();
      if (!session || session.status !== 'playing') return;
      commit({ ...session, status: 'paused', pausedAt: Date.now() }, { isActive: false });
    },

    resumeGame: () => {
      const { session } = get();
      if (!session || session.status !== 'paused') return;
      commit({ ...session, status: 'playing', pausedAt: null }, { isActive: true });
    },

    selectTile: (tileId) => {
      const { session, selectedTileId } = get();
      if (!session || !isPlayable(session.status)) {
        return { matched: false, invalid: false };
      }

      const tile = session.tiles.find((placed) => placed.tile.id === tileId);
      if (!tile || tile.removed) {
        return { matched: false, invalid: false };
      }
      const free = isTileFree(tile, session.tiles);

      if (selectedTileId === null) {
        // First pick: only free tiles can be selected.
        if (free) set({ selectedTileId: tileId });
        return { matched: false, invalid: false };
      }

      if (selectedTileId === tileId) {
        // Clicking the selected tile deselects it.
        set({ selectedTileId: null });
        return { matched: false, invalid: false };
      }

      const first = session.tiles.find((placed) => placed.tile.id === selectedTileId);
      if (!first || first.removed) {
        // Previous selection became invalid; replace or clear it.
        set({ selectedTileId: free ? tileId : null });
        return { matched: false, invalid: false };
      }

      if (!free) {
        // A blocked tile only shows info; the current selection is kept.
        return { matched: false, invalid: false };
      }

      if (canMatch(first, tile, session.tiles)) {
        set({ selectedTileId: null });
        get().removePair(first.tile.id, tile.tile.id);
        return { matched: true, invalid: false };
      }

      // No match: the new tile replaces the selection.
      set({ selectedTileId: tileId });
      return { matched: false, invalid: true };
    },

    deselectTile: () => set({ selectedTileId: null }),

    removePair: (tile1Id, tile2Id) => {
      const { session, config } = get();
      if (!session || !isPlayable(session.status)) return;

      const tile1 = session.tiles.find((placed) => placed.tile.id === tile1Id);
      const tile2 = session.tiles.find((placed) => placed.tile.id === tile2Id);
      if (!tile1 || !tile2 || tile1.removed || tile2.removed) return;
      if (!canMatch(tile1, tile2, session.tiles)) return;

      const snapshot = captureSnapshot(session);

      const now = Date.now();
      const timeSinceLast =
        session.combo.lastMatchTime > 0
          ? now - session.combo.lastMatchTime
          : Number.MAX_SAFE_INTEGER;
      const nextComboCount = timeSinceLast <= COMBO_WINDOW_MS ? session.combo.count + 1 : 1;
      const combo: ComboState = {
        count: nextComboCount,
        multiplier: getComboMultiplier(nextComboCount),
        lastMatchTime: now,
        label: getComboLabel(nextComboCount),
      };

      const scoreGained = calculatePairScore(
        [tile1, tile2],
        combo,
        timeSinceLast,
        session.difficultyMultiplier,
      );
      const nextPairsMatched = session.pairsMatched + 1;
      const bloomBonus = calculateBloomBonus(
        nextPairsMatched,
        session.difficultyMultiplier,
      );

      const tiles = session.tiles.map((placed) =>
        placed.tile.id === tile1Id || placed.tile.id === tile2Id
          ? { ...placed, removed: true }
          : placed,
      );

      let next: GameSession = {
        ...session,
        tiles,
        removedTileIds: [...session.removedTileIds, tile1Id, tile2Id],
        score: session.score + scoreGained + bloomBonus,
        combo,
        pairsMatched: nextPairsMatched,
        moveHistory: [...session.moveHistory, snapshot].slice(-MAX_HISTORY_DEPTH),
        redoStack: [],
      };

      const won = tiles.every((placed) => placed.removed);
      if (!won && findAllValidPairs(tiles).length === 0) {
        next = { ...next, status: 'no-moves' };
      }

      commit(next, {
        selectedTileId: null,
        hintHighlight: null,
        hintPair: null,
        comboTimer: now,
        isActive: isPlayable(next.status),
      });

      if (won) {
        // Finish through the normal game-over flow so the completion bonus,
        // streak, XP and statistics are applied exactly once.
        get().endGame('won');
      }
    },

    undoMove: () => {
      const { session } = get();
      if (!session || session.moveHistory.length === 0) return false;

      const snapshot = session.moveHistory[session.moveHistory.length - 1];
      const next: GameSession = {
        ...session,
        tiles: snapshot.tiles,
        removedTileIds: snapshot.removedTileIds,
        score: snapshot.score,
        combo: snapshot.combo,
        hintsUsed: snapshot.hintsUsed,
        shufflesUsed: snapshot.shufflesUsed,
        undosUsed: snapshot.undosUsed + 1,
        pairsMatched: snapshot.pairsMatched,
        elapsedMs: snapshot.elapsedMs,
        status:
          snapshot.status === 'won' || snapshot.status === 'no-moves'
            ? 'playing'
            : snapshot.status,
        moveHistory: session.moveHistory.slice(0, -1),
        redoStack: [...session.redoStack, captureSnapshot(session)],
      };

      commit(next, {
        selectedTileId: null,
        hintHighlight: null,
        hintPair: null,
        comboTimer: next.combo.lastMatchTime,
      });
      return true;
    },

    redoMove: () => {
      const { session } = get();
      if (!session || session.redoStack.length === 0) return false;

      const snapshot = session.redoStack[session.redoStack.length - 1];
      const next: GameSession = {
        ...session,
        tiles: snapshot.tiles,
        removedTileIds: snapshot.removedTileIds,
        score: snapshot.score,
        combo: snapshot.combo,
        hintsUsed: snapshot.hintsUsed,
        shufflesUsed: snapshot.shufflesUsed,
        undosUsed: snapshot.undosUsed,
        pairsMatched: snapshot.pairsMatched,
        elapsedMs: snapshot.elapsedMs,
        status: snapshot.status,
        moveHistory: [...session.moveHistory, captureSnapshot(session)],
        redoStack: session.redoStack.slice(0, -1),
      };

      commit(next, {
        selectedTileId: null,
        hintHighlight: null,
        hintPair: null,
        comboTimer: next.combo.lastMatchTime,
      });
      return true;
    },

    useHint: () => {
      const { session, config } = get();
      if (!session || !config || !isPlayable(session.status)) return null;
      if (session.hintsUsed >= config.hintsAllowed) return null;

      const hint = findBestHint(session.tiles);
      if (!hint) return null;

      const next = { ...session, hintsUsed: session.hintsUsed + 1 };
      const highlight = { tile1Id: hint.tile1Id, tile2Id: hint.tile2Id };
      commit(next, { hintHighlight: highlight, hintPair: { t1: hint.tile1Id, t2: hint.tile2Id } });
      return hint;
    },

    useShuffle: () => {
      const { session, config } = get();
      if (!session || !config || !isPlayable(session.status)) return false;
      if (session.shufflesUsed >= config.shufflesAllowed) return false;

      const shuffled = shuffleRemainingTiles(session.tiles, Date.now() % 2 ** 31);
      if (!shuffled) return false;

      const next = { ...session, tiles: shuffled, shufflesUsed: session.shufflesUsed + 1 };
      commit(next, { selectedTileId: null, hintHighlight: null, hintPair: null });
      return true;
    },

    checkNoMoves: () => {
      const { session } = get();
      if (!session || session.status !== 'playing') return false;
      if (session.tiles.every((placed) => placed.removed)) return false;

      const hasMoves = findAllValidPairs(session.tiles).length > 0;
      if (!hasMoves) {
        commit({ ...session, status: 'no-moves' });
      }
      return !hasMoves;
    },

    checkWin: () => {
      const { session } = get();
      if (!session) return false;
      return session.tiles.every((placed) => placed.removed);
    },

    updateTimer: (elapsedMs) => {
      const { session, config } = get();
      if (!session || session.status !== 'playing') return;

      const timedOut =
        !!config &&
        config.useTimer &&
        config.timeLimitMs > 0 &&
        elapsedMs >= config.timeLimitMs;

      // Persist at most once per second of game time.
      const secondChanged =
        Math.floor(elapsedMs / 1000) !== Math.floor(session.elapsedMs / 1000);
      if (secondChanged) {
        commit({ ...session, elapsedMs }, { isActive: true });
      } else {
        set({ session: { ...session, elapsedMs } });
      }

      if (timedOut) {
        get().endGame('lost');
      }
    },

    endGame: (status) => {
      const { session, config } = get();
      if (
        !session ||
        session.status === 'won' ||
        session.status === 'lost' ||
        session.status === 'abandoned'
      ) {
        return;
      }

      const completionBonus =
        status === 'won' && config ? calculateCompletionBonus(session, config) : 0;
      const ended: GameSession = {
        ...session,
        status,
        endedAt: Date.now(),
        score: session.score + completionBonus,
      };

      set({ session: ended, isActive: false, selectedTileId: null, hintHighlight: null, hintPair: null });

      if (status === 'abandoned') {
        get().saveCurrentGame();
        return;
      }

      try {
        deleteSave();
      } catch {
        /* ignore */
      }

      if (status === 'won' || status === 'lost') {
        const cleared = status === 'won';
        // Unused boosters are cashed into coins on the victory screen. The
        // grant happens here (exactly once); WinModal only displays it.
        const cashIn = config
          ? calculateBoosterCashIn(
              config.hintsAllowed - ended.hintsUsed,
              config.shufflesAllowed - ended.shufflesUsed,
              cleared,
            )
          : { hints: 0, shuffles: 0, coins: 0 };

        usePlayerStore.getState().updateStreak(cleared);
        usePlayerStore.getState().updateAfterGame({
          cleared,
          score: ended.score,
          timeMs: ended.elapsedMs,
          pairs: ended.pairsMatched,
          hints: ended.hintsUsed,
          shuffles: ended.shufflesUsed,
          combo: ended.combo.count,
          // Same formulas the results/win screens display, so what the player
          // is shown is exactly what lands in the wallet.
          coinsEarned: config ? calculateCoinGain(ended, config) : undefined,
          xpEarned: config ? calculateXpGain(ended, config) : undefined,
          boosterCoins: cashIn.coins,
        });
        useProgressStore.getState().recordMatch({
          sessionId: ended.id,
          undosUsed: ended.undosUsed,
          date: toDateKey(new Date()),
          mode: ended.mode,
          layoutId: ended.layoutId,
          layoutName: getLayoutMeta(ended.layoutId).name,
          score: ended.score,
          timeMs: ended.elapsedMs,
          cleared,
          pairsMatched: ended.pairsMatched,
          highestCombo: ended.combo.count,
          hintsUsed: ended.hintsUsed,
          shufflesUsed: ended.shufflesUsed,
        });
      }
    },

    loadSession: (session) => {
      set({
        session,
        isActive: isPlayable(session.status),
        selectedTileId: null,
        hintHighlight: null,
        hintPair: null,
        comboTimer: session.combo.lastMatchTime,
      });
    },

    resetGame: () => {
      removeData(ACTIVE_GAME_KEY);
      set({
        session: null,
        config: null,
        selectedTileId: null,
        hintHighlight: null,
        hintPair: null,
        comboTimer: 0,
        isActive: false,
      });
    },

    undoLastMove: () => get().undoMove(),

    saveCurrentGame: () => {
      const { session } = get();
      if (session && (session.status === 'playing' || session.status === 'paused')) {
        saveGame(session);
      }
    },

    setHintPair: (pair) =>
      set({
        hintPair: pair,
        hintHighlight: pair ? { tile1Id: pair.t1, tile2Id: pair.t2 } : null,
      }),
  };
});
