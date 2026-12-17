"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { clamp } from "./util";

/** screen = world × scale + (x, y) */
export interface View {
  x: number;
  y: number;
  scale: number;
}

interface Options {
  world: { w: number; h: number };
  minScale: number;
  maxScale: number;
  initial: (viewport: { w: number; h: number }) => View;
}

const ATTR_NO_PAN = "data-no-pan";
const ATTR_TOUCH_PAN = "data-touch-pan";
/** Element handles its own pointers; the board won't pan from it. */
export const noPan = { [ATTR_NO_PAN]: "" };
/** Like noPan for mouse/pen, but a finger on it still pans/pinches the board. */
export const touchPans = { [ATTR_NO_PAN]: "", [ATTR_TOUCH_PAN]: "" };

/**
 * Pan & zoom for a large "world" inside a viewport.
 *
 * - Drag the background (mouse, pen or one finger) to pan; pinch to zoom.
 * - Trackpad: two-finger scroll pans, pinch (ctrl+wheel) zooms. Mouse wheel
 *   with ⌘/ctrl zooms.
 * - Keyboard (viewport focused): arrows pan, + / − zoom, 0 fits everything.
 *
 * The transform is written straight to the DOM every frame, and React only
 * gets a throttled `view` snapshot — so pans don't re-render hundreds of
 * children. Elements marked with `{...noPan}` handle their own pointers.
 */
export function usePanZoom({ world, minScale, maxScale, initial }: Options) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<View>({ x: 0, y: 0, scale: 1 });
  const [view, setView] = useState<View>(viewRef.current);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [gesturing, setGesturing] = useState(false);
  const worldSize = useRef(world);
  worldSize.current = world;
  const snapshotTimer = useRef<number | null>(null);
  const anim = useRef<number | null>(null);
  const movedRef = useRef(false);
  const releaseRef = useRef<(id: number) => void>(() => undefined);
  const initialised = useRef(false);

  const vpSize = () => {
    const el = viewportRef.current;
    return el ? { w: el.clientWidth, h: el.clientHeight } : { w: 0, h: 0 };
  };

  const constrain = useCallback(
    (v: View): View => {
      const { w: vw, h: vh } = vpSize();
      const s = clamp(v.scale, minScale, maxScale);
      const ww = worldSize.current.w * s;
      const wh = worldSize.current.h * s;
      // A little give at the edges, but never miles of empty wall.
      const slackX = Math.min(vw * 0.2, 80);
      const slackY = Math.min(vh * 0.2, 80);
      return {
        scale: s,
        x: clamp(v.x, Math.min(0, vw - ww) - slackX, Math.max(0, vw - ww) + slackX),
        y: clamp(v.y, Math.min(0, vh - wh) - slackY, Math.max(0, vh - wh) + slackY),
      };
    },
    [minScale, maxScale],
  );

  const write = useCallback(
    (v: View, immediateSnapshot = false) => {
      const next = constrain(v);
      viewRef.current = next;
      const el = worldRef.current;
      if (el) el.style.transform = `translate3d(${next.x}px, ${next.y}px, 0) scale(${next.scale})`;
      if (immediateSnapshot) {
        setView(next);
        return;
      }
      if (snapshotTimer.current === null) {
        snapshotTimer.current = window.setTimeout(() => {
          snapshotTimer.current = null;
          setView({ ...viewRef.current });
        }, 90);
      }
    },
    [constrain],
  );

  const stopAnim = () => {
    if (anim.current !== null) cancelAnimationFrame(anim.current);
    anim.current = null;
  };

  const animateTo = useCallback(
    (target: View, ms = 480) => {
      stopAnim();
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const from = { ...viewRef.current };
      const to = constrain(target);
      if (reduce || ms <= 0) return write(to, true);
      const t0 = performance.now();
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / ms);
        const e = 1 - Math.pow(1 - p, 3);
        write({
          x: from.x + (to.x - from.x) * e,
          y: from.y + (to.y - from.y) * e,
          scale: from.scale + (to.scale - from.scale) * e,
        });
        if (p < 1) anim.current = requestAnimationFrame(step);
        else {
          anim.current = null;
          write(to, true);
        }
      };
      anim.current = requestAnimationFrame(step);
    },
    [constrain, write],
  );

  /** Zoom by `factor`, keeping the given viewport point fixed. */
  const zoomAround = useCallback(
    (factor: number, px: number, py: number, animate = false) => {
      const v = viewRef.current;
      const s = clamp(v.scale * factor, minScale, maxScale);
      const k = s / v.scale;
      const next = { scale: s, x: px - (px - v.x) * k, y: py - (py - v.y) * k };
      if (animate) animateTo(next, 260);
      else write(next);
    },
    [minScale, maxScale, animateTo, write],
  );

  const zoomBy = useCallback(
    (factor: number) => {
      const { w, h } = vpSize();
      zoomAround(factor, w / 2, h / 2, true);
    },
    [zoomAround],
  );

  /** Centre a world point (optionally at a given scale). */
  const focusOn = useCallback(
    (wx: number, wy: number, scale?: number, ms?: number) => {
      const { w, h } = vpSize();
      const s = clamp(scale ?? viewRef.current.scale, minScale, maxScale);
      animateTo({ scale: s, x: w / 2 - wx * s, y: h / 2 - wy * s }, ms);
    },
    [animateTo, minScale, maxScale],
  );

  /** Fit a world rectangle into the viewport. */
  const fitBounds = useCallback(
    (b: { x: number; y: number; w: number; h: number }, padding = 48, ms?: number) => {
      const { w, h } = vpSize();
      if (!w || !h) return;
      const s = clamp(Math.min((w - padding * 2) / b.w, (h - padding * 2) / b.h), minScale, maxScale);
      animateTo({ scale: s, x: w / 2 - (b.x + b.w / 2) * s, y: h / 2 - (b.y + b.h / 2) * s }, ms);
    },
    [animateTo, minScale, maxScale],
  );

  const toWorld = useCallback((clientX: number, clientY: number) => {
    const r = viewportRef.current?.getBoundingClientRect();
    const v = viewRef.current;
    if (!r) return { x: 0, y: 0 };
    return { x: (clientX - r.left - v.x) / v.scale, y: (clientY - r.top - v.y) / v.scale };
  }, []);

  /** True if the last background gesture moved (so a click should be ignored). */
  const didPan = useCallback(() => movedRef.current, []);

  // Initial placement + keep within bounds on resize.
  useLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const apply = () => {
      const s = vpSize();
      setSize(s);
      if (!s.w || !s.h) return;
      if (!initialised.current) {
        initialised.current = true;
        write(initial(s), true);
      } else write(viewRef.current, true);
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [write]);

  // Pointer / wheel / keyboard gestures.
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let start: { view: View; x: number; y: number; dist: number; mid: { x: number; y: number } } | null = null;

    const rect = () => el.getBoundingClientRect();
    const midAndDist = () => {
      const [a, b] = Array.from(pointers.values());
      return { mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
    };
    const begin = () => {
      const r = rect();
      const pts = Array.from(pointers.values());
      if (pts.length >= 2) {
        const { mid, dist } = midAndDist();
        start = { view: { ...viewRef.current }, x: 0, y: 0, dist, mid: { x: mid.x - r.left, y: mid.y - r.top } };
      } else if (pts.length === 1) {
        start = { view: { ...viewRef.current }, x: pts[0].x, y: pts[0].y, dist: 0, mid: { x: 0, y: 0 } };
      } else start = null;
    };

    const down = (e: PointerEvent) => {
      const own = (e.target as HTMLElement).closest(`[${ATTR_NO_PAN}]`);
      const fingerOnItem = !!own && e.pointerType === "touch" && own.hasAttribute(ATTR_TOUCH_PAN);
      if (own && !fingerOnItem) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      stopAnim();
      if (pointers.size === 0) movedRef.current = false;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      // A finger on an item stays implicitly captured by the item (so a tap
      // still clicks it); its moves bubble up here and pan the board.
      if (!fingerOnItem) {
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* synthetic or already-released pointer: panning still works without capture */
        }
      }
      begin();
      setGesturing(true);
    };
    const move = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId) || !start) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2 && start.dist) {
        const r = rect();
        const { mid, dist } = midAndDist();
        const s = clamp(start.view.scale * (dist / start.dist), minScale, maxScale);
        const wx = (start.mid.x - start.view.x) / start.view.scale;
        const wy = (start.mid.y - start.view.y) / start.view.scale;
        movedRef.current = true;
        write({ scale: s, x: mid.x - r.left - wx * s, y: mid.y - r.top - wy * s });
      } else if (pointers.size === 1) {
        const dx = e.clientX - start.x;
        const dy = e.clientY - start.y;
        if (!movedRef.current && Math.hypot(dx, dy) < 4) return;
        movedRef.current = true;
        write({ ...start.view, x: start.view.x + dx, y: start.view.y + dy });
      }
    };
    const up = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.delete(e.pointerId);
      begin();
      if (pointers.size === 0) {
        setGesturing(false);
        write(viewRef.current, true);
      }
    };
    releaseRef.current = (id: number) => {
      if (!pointers.delete(id)) return;
      begin();
      if (pointers.size === 0) {
        setGesturing(false);
        write(viewRef.current, true);
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnim();
      const r = rect();
      if (e.ctrlKey || e.metaKey) {
        // Trackpad pinches arrive as small ctrl+wheel deltas; mouse wheels as big
        // jumps, so clamp each event to keep a single notch gentle.
        const dy = clamp(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY, -60, 60);
        const factor = Math.exp(-dy * 0.006);
        zoomAround(factor, e.clientX - r.left, e.clientY - r.top);
      } else {
        const unit = e.deltaMode === 1 ? 32 : 1;
        const v = viewRef.current;
        write({ ...v, x: v.x - e.deltaX * unit, y: v.y - e.deltaY * unit });
      }
    };
    const key = (e: KeyboardEvent) => {
      if (e.target !== el) return;
      const v = viewRef.current;
      const step = e.shiftKey ? 240 : 80;
      const map: Record<string, () => void> = {
        ArrowLeft: () => animateTo({ ...v, x: v.x + step }, 160),
        ArrowRight: () => animateTo({ ...v, x: v.x - step }, 160),
        ArrowUp: () => animateTo({ ...v, y: v.y + step }, 160),
        ArrowDown: () => animateTo({ ...v, y: v.y - step }, 160),
        "+": () => zoomBy(1.25),
        "=": () => zoomBy(1.25),
        "-": () => zoomBy(0.8),
        _: () => zoomBy(0.8),
      };
      const fn = map[e.key];
      if (fn) {
        e.preventDefault();
        fn();
      }
    };

    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("keydown", key);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
      el.removeEventListener("keydown", key);
    };
  }, [write, zoomAround, zoomBy, animateTo, minScale, maxScale]);

  useEffect(
    () => () => {
      stopAnim();
      if (snapshotTimer.current !== null) clearTimeout(snapshotTimer.current);
    },
    [],
  );

  return {
    viewportRef,
    worldRef,
    view,
    viewport: size,
    gesturing,
    getView: () => viewRef.current,
    zoomBy,
    focusOn,
    fitBounds,
    toWorld,
    didPan,
    /** Stop treating this pointer as a pan (e.g. a long-press picked an item up). */
    releasePointer: (id: number) => releaseRef.current(id),
  };
}
