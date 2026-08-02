import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  CSSProperties,
  PointerEvent as ReactPointerEvent,
  RefObject,
  WheelEvent as ReactWheelEvent,
} from 'react';

const MIN_SCALE = 0.3;
const MAX_SCALE = 4;
const WHEEL_ZOOM_FACTOR = 1.15;
const NATIVE_WHEEL_SKIP_MS = 100;
/** Total pointer movement (px) beyond which a press counts as a drag, not a tap. */
const DRAG_CLICK_THRESHOLD = 8;
/** How long after a drag a stray `click` event is suppressed (it would otherwise
 *  fire on the tile the drag started on). */
const GESTURE_SUPPRESS_MS = 120;

/**
 * Shared gesture signal: true briefly after a pan/pinch drag. Tiles check this
 * before handling clicks so a drag that started on a tile does not select it.
 */
export const viewGesture: { pannedRecently: boolean } = { pannedRecently: false };

interface PinchState {
  startDist: number;
  startScale: number;
  midX: number;
  midY: number;
  startOffsetX: number;
  startOffsetY: number;
}

/**
 * Board zoom/pan with mouse, touch, and trackpad input:
 * - Drag with one pointer (or the middle of a pinch) to pan.
 * - Pinch with two pointers to zoom and pan.
 * - Mouse wheel / trackpad pinch-zoom anchors on the cursor position.
 *
 * Mutations are applied through refs and flushed to state once per frame via
 * `requestAnimationFrame` for smooth transforms. The wheel listener is
 * attached natively (non-passive) so `preventDefault` actually works (React
 * wheel handlers are passive at the root); the returned `handlers.onWheel`
 * covers the case where the container ref is unavailable and skips events
 * the native listener already handled.
 *
 * Spread `handlers` on the container and apply `transformStyle` to the
 * element you want to transform.
 */
export function useBoardTransform(containerRef: RefObject<HTMLDivElement>) {
  const [scale, setScaleState] = useState(1);
  const [offsetX, setOffsetXState] = useState(0);
  const [offsetY, setOffsetYState] = useState(0);
  const [isPanning, setIsPanning] = useState(false);

  const scaleRef = useRef(1);
  const offsetXRef = useRef(0);
  const offsetYRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<PinchState | null>(null);
  const wheelHandledAtRef = useRef(0);
  /** Accumulated pointer movement since the last pointerdown (for click suppression). */
  const dragDistanceRef = useRef(0);
  const suppressTimerRef = useRef<number | null>(null);

  const clampScale = useCallback((value: number) => {
    return Math.min(MAX_SCALE, Math.max(MIN_SCALE, value));
  }, []);

  const scheduleCommit = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      setScaleState(scaleRef.current);
      setOffsetXState(offsetXRef.current);
      setOffsetYState(offsetYRef.current);
    });
  }, []);

  /** Zoom by `factor`, keeping the content point under `(clientX, clientY)` fixed. */
  const zoomAt = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const newScale = clampScale(scaleRef.current * factor);
      if (newScale === scaleRef.current) return;
      const rect = containerRef.current?.getBoundingClientRect();
      const anchorX = rect ? (clientX !== undefined ? clientX - rect.left : rect.width / 2) : 0;
      const anchorY = rect ? (clientY !== undefined ? clientY - rect.top : rect.height / 2) : 0;
      const ratio = newScale / scaleRef.current;
      offsetXRef.current = anchorX - (anchorX - offsetXRef.current) * ratio;
      offsetYRef.current = anchorY - (anchorY - offsetYRef.current) * ratio;
      scaleRef.current = newScale;
      scheduleCommit();
    },
    [containerRef, clampScale, scheduleCommit],
  );

  const setScale = useCallback(
    (nextScale: number) => {
      const newScale = clampScale(nextScale);
      if (newScale === scaleRef.current) return;
      scaleRef.current = newScale;
      scheduleCommit();
    },
    [clampScale, scheduleCommit],
  );

  const resetView = useCallback(() => {
    scaleRef.current = 1;
    offsetXRef.current = 0;
    offsetYRef.current = 0;
    scheduleCommit();
  }, [scheduleCommit]);

  const zoomIn = useCallback(() => zoomAt(WHEEL_ZOOM_FACTOR), [zoomAt]);
  const zoomOut = useCallback(() => zoomAt(1 / WHEEL_ZOOM_FACTOR), [zoomAt]);

  const onPointerDown = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    dragDistanceRef.current = 0;
    // Presses on tiles/buttons must keep their native click. Only background
    // presses are captured (so panning keeps tracking outside the viewport);
    // tile presses still pan once the pointer moves, and the click that would
    // follow a drag is suppressed via `viewGesture`.
    const target = e.target as HTMLElement;
    const isInteractive = Boolean(target.closest('button, a, [data-tile-id]'));
    const el = e.currentTarget;
    if (!isInteractive) {
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // Pointer capture unsupported.
      }
    }
    const rect = el.getBoundingClientRect();
    pointersRef.current.set(e.pointerId, {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });

    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = {
        startDist: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
        startScale: scaleRef.current,
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
        startOffsetX: offsetXRef.current,
        startOffsetY: offsetYRef.current,
      };
    } else {
      setIsPanning(true);
    }
  }, []);

  const onPointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const map = pointersRef.current;
      const previous = map.get(e.pointerId);
      if (!previous) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (map.size === 1) {
        // One pointer: pan.
        dragDistanceRef.current += Math.abs(x - previous.x) + Math.abs(y - previous.y);
        offsetXRef.current += x - previous.x;
        offsetYRef.current += y - previous.y;
        previous.x = x;
        previous.y = y;
        scheduleCommit();
      } else if (map.size === 2 && pinchRef.current) {
        // Two pointers: pinch zoom + pan from the midpoint movement.
        map.set(e.pointerId, { x, y });
        const [a, b] = [...map.values()];
        const dist = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const pinch = pinchRef.current;
        scaleRef.current = clampScale(pinch.startScale * (dist / pinch.startDist));
        offsetXRef.current = pinch.startOffsetX + (midX - pinch.midX);
        offsetYRef.current = pinch.startOffsetY + (midY - pinch.midY);
        scheduleCommit();
      }
    },
    [clampScale, scheduleCommit],
  );

  const onPointerUp = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    const pointerCount = pointersRef.current.size;
    if (pointerCount === 0) {
      pinchRef.current = null;
      setIsPanning(false);
      if (dragDistanceRef.current > DRAG_CLICK_THRESHOLD) {
        // The press turned into a drag — suppress the click that will follow.
        if (suppressTimerRef.current !== null) window.clearTimeout(suppressTimerRef.current);
        viewGesture.pannedRecently = true;
        suppressTimerRef.current = window.setTimeout(() => {
          viewGesture.pannedRecently = false;
        }, GESTURE_SUPPRESS_MS);
      }
    } else if (pointerCount === 1) {
      // Dropped out of a pinch; the remaining pointer continues panning.
      pinchRef.current = null;
      setIsPanning(true);
    }
  }, []);
  const onPointerCancel = onPointerUp;

  const applyWheelZoom = useCallback(
    (e: { deltaY: number; clientX: number; clientY: number }) => {
      const steps = Math.min(3, Math.max(0.2, Math.abs(e.deltaY) / 100));
      const factor = Math.pow(WHEEL_ZOOM_FACTOR, e.deltaY < 0 ? steps : -steps);
      zoomAt(factor, e.clientX, e.clientY);
    },
    [zoomAt],
  );

  // Native non-passive wheel listener so preventDefault works.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      wheelHandledAtRef.current = Date.now();
      applyWheelZoom(e);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    const previousTouchAction = el.style.touchAction;
    el.style.touchAction = 'none';
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.style.touchAction = previousTouchAction;
    };
  }, [containerRef, applyWheelZoom]);

  // React-compatible wheel handler (used when the container ref is absent);
  // skips events already handled by the native listener.
  const onWheel = useCallback(
    (e: ReactWheelEvent<HTMLDivElement>) => {
      const now = Date.now();
      if (now - wheelHandledAtRef.current < NATIVE_WHEEL_SKIP_MS) {
        wheelHandledAtRef.current = 0;
        return;
      }
      applyWheelZoom(e);
    },
    [applyWheelZoom],
  );

  // Cancel any pending frame on unmount.
  useEffect(
    () => () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  const transformStyle = useMemo<CSSProperties>(
    () => ({
      transform: `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`,
      transformOrigin: '0 0',
      willChange: 'transform',
      userSelect: 'none',
      WebkitUserSelect: 'none',
      touchAction: 'none',
    }),
    [scale, offsetX, offsetY],
  );

  return {
    scale,
    offsetX,
    offsetY,
    isPanning,
    setScale,
    resetView,
    zoomIn,
    zoomOut,
    transformStyle,
    handlers: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onWheel },
  };
}
