// ─── Board Viewport ────────────────────────────────────────
// Zoomable / pannable container for the board.
//
// - Owns zoom/pan state via `useBoardTransform` (drag, pinch,
//   wheel) and applies it as a CSS transform on the stage.
// - Clamps the rendered zoom to [0.5, 3.0] and keeps the board
//   from being panned completely off screen (sticky edges).
// - The hook captures the pointer on the stage, which retargets
//   the browser's click event to the stage instead of the tile.
//   We forward the click to the element actually under the
//   cursor, and suppress it entirely when the gesture was a pan.

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { CSSProperties, MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { useBoardTransform } from '@/hooks/useBoardTransform';
import { clamp } from '@/utils';
import styles from './BoardViewport.module.css';

export interface BoardViewportProps {
  children: ReactNode;
  /** Called after the reset-view button restores the default transform. */
  onResetView?: () => void;
}

const MIN_ZOOM = 0.3;
const MAX_ZOOM = 4.0;
const ZOOM_STEP = 1.25;
/** Pointer movement (px) above which a gesture counts as a pan, not a tap. */
const PAN_CLICK_THRESHOLD = 8;

interface Size {
  w: number;
  h: number;
}

export function BoardViewport({ children, onResetView }: BoardViewportProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const {
    scale,
    offsetX,
    offsetY,
    isPanning,
    setScale,
    resetView,
    transformStyle,
    handlers,
  } = useBoardTransform(stageRef);

  // ── Sizing (for pan containment) ─────────────────────────
  const [viewportSize, setViewportSize] = useState<Size>({ w: 0, h: 0 });
  const [contentSize, setContentSize] = useState<Size>({ w: 0, h: 0 });

  const measure = useCallback(() => {
    const viewport = viewportRef.current;
    const stage = stageRef.current;
    if (!viewport || !stage) return;
    const vw = viewport.offsetWidth;
    const vh = viewport.offsetHeight;
    setViewportSize((prev) => (prev.w === vw && prev.h === vh ? prev : { w: vw, h: vh }));
    // The stage fills the viewport; the board is its first child. offset*
    // ignores CSS transforms, so this is the untransformed board size.
    const board = stage.querySelector('[data-board-content]') as HTMLElement | null;
    const bw = board ? board.offsetWidth : 0;
    const bh = board ? board.offsetHeight : 0;
    setContentSize((prev) => (prev.w === bw && prev.h === bh ? prev : { w: bw, h: bh }));
  }, []);

  useLayoutEffect(() => {
    measure();
    const viewport = viewportRef.current;
    if (viewport) {
      const observer = new ResizeObserver(measure);
      observer.observe(viewport);
      window.addEventListener('resize', measure);
      return () => {
        observer.disconnect();
        window.removeEventListener('resize', measure);
      };
    }
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [measure]);

  // Re-measure whenever the board's footprint changes.
  useLayoutEffect(() => {
    measure();
  }, [children, measure]);

  // ── Rendered transform: zoom clamped to [0.5, 3.0], pan clamped
  //    so the board can never be pushed completely off screen. ──
  const clampedTransform = useMemo<CSSProperties>(() => {
    if (!viewportSize.w || !viewportSize.h || !contentSize.w || !contentSize.h) {
      return { ...transformStyle };
    }
    const isPhone = viewportSize.w <= 720;
    const isCompactLandscape = isPhone && viewportSize.w > viewportSize.h && viewportSize.h <= 650;
    const leftInset = isCompactLandscape ? 10 : isPhone ? 12 : 28;
    const rightInset = isCompactLandscape ? 94 : isPhone ? 12 : 28;
    const topInset = isCompactLandscape ? 68 : isPhone ? 128 : 150;
    const bottomInset = isCompactLandscape ? 10 : isPhone ? 92 : 110;
    const availableW = Math.max(1, viewportSize.w - leftInset - rightInset);
    const availableH = Math.max(1, viewportSize.h - topInset - bottomInset);
    const naturalFit = Math.min(availableW / contentSize.w, availableH / contentSize.h);
    // On phones, never shrink the tile faces into unreadable targets. Large
    // boards intentionally extend beyond the play zone and remain reachable by
    // drag/pinch, while compact boards still grow to use the available space.
    const mobileReadableFloor = isCompactLandscape ? 0.56 : isPhone ? 0.64 : MIN_ZOOM;
    const fitScale = clamp(Math.max(naturalFit, mobileReadableFloor), MIN_ZOOM, 1.75);
    const zoom = clamp(scale * fitScale, MIN_ZOOM, MAX_ZOOM);
    const visualW = contentSize.w * zoom;
    const visualH = contentSize.h * zoom;
    const baseX = leftInset + (availableW - visualW) / 2;
    const baseY = topInset + (availableH - visualH) / 2;
    const maxShiftX = Math.abs(availableW - visualW) / 2;
    const maxShiftY = Math.abs(availableH - visualH) / 2;
    return {
      ...transformStyle,
      transform: `translate3d(${baseX + clamp(offsetX, -maxShiftX, maxShiftX)}px, ${baseY + clamp(offsetY, -maxShiftY, maxShiftY)}px, 0) scale(${zoom})`,
      transformOrigin: '0 0',
    };
  }, [transformStyle, scale, offsetX, offsetY, viewportSize, contentSize]);

  // ── Gestures: track whether the pointer moved far enough to be a pan,
  //    so taps still reach the tiles but drags do not. ────────────────
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const didDragRef = useRef(false);

  const handlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      didDragRef.current = false;
      pointerStartRef.current = { x: e.clientX, y: e.clientY };
      handlers.onPointerDown(e);
    },
    [handlers],
  );

  const handlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const start = pointerStartRef.current;
      if (start) {
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (dx * dx + dy * dy > PAN_CLICK_THRESHOLD * PAN_CLICK_THRESHOLD) {
          didDragRef.current = true;
        }
      }
      handlers.onPointerMove(e);
    },
    [handlers],
  );

  const handlePointerUp = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      pointerStartRef.current = null;
      handlers.onPointerUp(e);
    },
    [handlers],
  );

  /**
   * The stage captures the pointer during a gesture, so the browser
   * delivers the resulting click to the stage rather than the tile.
   * When the gesture was a tap (not a pan), forward the click to the
   * element under the cursor; when it was a pan, swallow it.
   */
  const handleClickCapture = useCallback((e: ReactMouseEvent<HTMLDivElement>) => {
    if (didDragRef.current) {
      didDragRef.current = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (e.target === stageRef.current) {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const button = el?.closest('button');
      if (button && button !== e.target) {
        e.preventDefault();
        e.stopPropagation();
        button.click();
      }
    }
  }, []);

  // ── Zoom controls (clamped to [0.5, 3.0]) ────────────────
  const zoom = clamp(scale, MIN_ZOOM, MAX_ZOOM);

  const handleZoomIn = useCallback(() => {
    setScale(clamp(scale * ZOOM_STEP, MIN_ZOOM, MAX_ZOOM));
  }, [setScale, scale]);

  const handleZoomOut = useCallback(() => {
    setScale(clamp(scale / ZOOM_STEP, MIN_ZOOM, MAX_ZOOM));
  }, [setScale, scale]);

  const handleReset = useCallback(() => {
    resetView();
    onResetView?.();
  }, [resetView, onResetView]);

  return (
    <div ref={viewportRef} className={styles.viewport}>
      <div
        ref={stageRef}
        className={`${styles.stage}${isPanning ? ` ${styles.stagePanning}` : ''}`}

        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handlers.onWheel}
        onClickCapture={handleClickCapture}
      >
        <div className={styles.content} data-board-content style={clampedTransform}>{children}</div>
      </div>

      <div className={styles.controls} role="group" aria-label="Board view controls">
        <button
          type="button"
          className={styles.controlButton}
          onClick={handleZoomIn}
          disabled={zoom >= MAX_ZOOM - 1e-6}
          aria-label="Zoom in"
        >
          <Plus size={20} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          className={styles.controlButton}
          onClick={handleZoomOut}
          disabled={zoom <= MIN_ZOOM + 1e-6}
          aria-label="Zoom out"
        >
          <Minus size={20} strokeWidth={2.5} />
        </button>
        <button
          type="button"
          className={styles.controlButton}
          onClick={handleReset}
          aria-label="Reset view"
        >
          <RotateCcw size={18} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

BoardViewport.displayName = 'BoardViewport';
