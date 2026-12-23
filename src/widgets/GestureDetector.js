/**
 * @file GestureDetector.js
 * @description Makes a subtree answer to a pointer: a two-axis pan with
 *   velocity, and a swipe at the end when the travel passes the threshold.
 *   One pointer at a time (the first pointer wins), so a pinch belongs to a
 *   future multi-pointer gesture rather than being half-handled here. The
 *   element gets `touch-action: none` while a gesture can start, so the
 *   browser does not steal the drag for scrolling.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const DEFAULT_THRESHOLD = 24;

/**
 * A gesture-aware wrapper.
 *
 * @param {Object} [props]
 * @param {Widget|Widget[]} [props.child] - Content to wrap.
 * @param {Widget|Widget[]} [props.children] - Alias for `child`.
 * @param {Object} [props.onPan] - Called on every move:
 *   `{ dx, dy, deltaX, deltaY, distance, velocityX, velocityY, velocity, pointerId }`.
 * @param {Object} [props.onSwipe] - Called on release when the travel is at
 *   least `swipeThreshold`:
 *   `{ direction: "left"|"right"|"up"|"down", dx, dy, distance, velocityX, velocityY }`.
 * @param {Object} [props.onPanEnd] - Called on release or cancel with the same
 *   travel plus `{ cancelled }`.
 * @param {boolean} [props.disabled=false] - Ignores pointers.
 * @param {number} [props.swipeThreshold=24] - Travel in pixels that commits a
 *   swipe.
 * @returns {HTMLElement} The wrapper element, with the handlers attached.
 */
export const GestureDetector = (props = {}) => {
  const {
    child,
    children,
    onPan,
    onSwipe,
    onPanEnd,
    onScale,
    onRotate,
    onScaleEnd,
    onRotateEnd,
    disabled = false,
    swipeThreshold = DEFAULT_THRESHOLD,
    ...rest
  } = props;

  let currentOnPan = onPan;
  let currentOnSwipe = onSwipe;
  let currentOnPanEnd = onPanEnd;
  let currentOnScale = onScale;
  let currentOnRotate = onRotate;
  let currentOnScaleEnd = onScaleEnd;
  let currentOnRotateEnd = onRotateEnd;
  let currentDisabled = Boolean(disabled);
  let currentThreshold = swipeThreshold;

  const content = child !== undefined ? child : children;
  const root = WidgetFactory({
    tag: "div",
    widgetName: "GestureDetector",
    display: "block",
    ...(Array.isArray(content) ? { children: content } : { child: content }),
    ...rest,
  });

  let pointerId = null;
  const pointers = new Map(); // pointerId -> { x, y } (two-finger scale/rotate)
  let twoFinger = false;
  let pinchStartDist = 0;
  let pinchStartAngle = 0;
  let lastScale = 1;
  let lastRotation = 0;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let lastTime = 0;
  let velocityX = 0;
  let velocityY = 0;

  const syncTouch = () => {
    root.style.touchAction =
      currentDisabled || (!currentOnPan && !currentOnSwipe && !currentOnScale && !currentOnRotate)
        ? "auto"
        : "none";
  };

  const onPointerDown = (event) => {
    if (currentDisabled) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      twoFinger = true;
      pointerId = null;
      const [a, b] = [...pointers.values()];
      pinchStartDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      pinchStartAngle = Math.atan2(b.y - a.y, b.x - a.x);
      lastScale = 1;
      lastRotation = 0;
      root.addEventListener("pointermove", onPointerMove);
      root.addEventListener("pointerup", onPointerUp);
      root.addEventListener("pointercancel", onPointerCancel);
      return;
    }
    if (pointerId !== null) return; // a single pointer already owns the pan
    pointerId = event.pointerId;
    startX = lastX = event.clientX;
    startY = lastY = event.clientY;
    lastTime = event.timeStamp;
    velocityX = velocityY = 0;
    try {
      root.setPointerCapture?.(event.pointerId);
    } catch {
      // A synthetic pointer may not be capturable; the document listeners
      // below still carry the gesture.
    }
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", onPointerUp);
    root.addEventListener("pointercancel", onPointerCancel);
  };

  const onPointerMove = (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (twoFinger && pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      const scale = dist / pinchStartDist;
      const rotation = angle - pinchStartAngle;
      if (scale !== lastScale) {
        lastScale = scale;
        currentOnScale?.({ scale, focalX: (a.x + b.x) / 2, focalY: (a.y + b.y) / 2 });
      }
      if (rotation !== lastRotation) {
        lastRotation = rotation;
        currentOnRotate?.({ rotation, focalX: (a.x + b.x) / 2, focalY: (a.y + b.y) / 2 });
      }
      return;
    }
    if (event.pointerId !== pointerId) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const now = event.timeStamp;
    const dt = Math.max(1, now - lastTime);
    velocityX = (event.clientX - lastX) / dt;
    velocityY = (event.clientY - lastY) / dt;
    lastX = event.clientX;
    lastY = event.clientY;
    lastTime = now;
    currentOnPan?.({
      dx,
      dy,
      deltaX: dx,
      deltaY: dy,
      distance: Math.hypot(dx, dy),
      velocityX,
      velocityY,
      velocity: Math.hypot(velocityX, velocityY),
      pointerId,
    });
  };

  const endTwoFinger = (cancelled) => {
    twoFinger = false;
    currentOnScaleEnd?.({ scale: lastScale, cancelled });
    currentOnRotateEnd?.({ rotation: lastRotation, cancelled });
    pointerId = null;
    startX = startY = 0;
  };

  const finish = (event, cancelled) => {
    if (event.pointerId !== pointerId) return;
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerUp);
    root.removeEventListener("pointercancel", onPointerCancel);
    try {
      root.releasePointerCapture?.(pointerId);
    } catch {
      // Already released; nothing to undo.
    }
    pointerId = null;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    const distance = Math.hypot(dx, dy);
    if (!cancelled && distance >= currentThreshold) {
      const direction =
        Math.abs(dx) > Math.abs(dy)
          ? dx > 0 ? "right" : "left"
          : dy > 0 ? "down" : "up";
      currentOnSwipe?.({ direction, dx, dy, distance, velocityX, velocityY });
    }
    currentOnPanEnd?.({ dx, dy, distance, cancelled, velocityX, velocityY });
  };

  const onPointerUp = (event) => {
    pointers.delete(event.pointerId);
    if (twoFinger) {
      if (pointers.size < 2) endTwoFinger(false);
      return;
    }
    finish(event, false);
  };
  const onPointerCancel = (event) => {
    pointers.delete(event.pointerId);
    if (twoFinger) {
      if (pointers.size < 2) endTwoFinger(true);
      return;
    }
    finish(event, true);
  };

  root.addEventListener("pointerdown", onPointerDown);
  root.onUnmount(() => {
    root.removeEventListener("pointerdown", onPointerDown);
    root.removeEventListener("pointermove", onPointerMove);
    root.removeEventListener("pointerup", onPointerUp);
    root.removeEventListener("pointercancel", onPointerCancel);
  });

  syncTouch();

  composeUpdate(
    root,
    ["onPan", "onSwipe", "onPanEnd", "onScale", "onRotate", "onScaleEnd", "onRotateEnd", "disabled", "swipeThreshold"],
    (next) => {
      if (next.onPan !== undefined) currentOnPan = next.onPan;
      if (next.onSwipe !== undefined) currentOnSwipe = next.onSwipe;
      if (next.onPanEnd !== undefined) currentOnPanEnd = next.onPanEnd;
      if (next.onScale !== undefined) currentOnScale = next.onScale;
      if (next.onRotate !== undefined) currentOnRotate = next.onRotate;
      if (next.onScaleEnd !== undefined) currentOnScaleEnd = next.onScaleEnd;
      if (next.onRotateEnd !== undefined) currentOnRotateEnd = next.onRotateEnd;
      if (next.disabled !== undefined) currentDisabled = Boolean(next.disabled);
      if (next.swipeThreshold !== undefined) currentThreshold = next.swipeThreshold;
      syncTouch();
    },
  );

  return root;
};

export default GestureDetector;