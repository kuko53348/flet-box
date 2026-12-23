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
    disabled = false,
    swipeThreshold = DEFAULT_THRESHOLD,
    ...rest
  } = props;

  let currentOnPan = onPan;
  let currentOnSwipe = onSwipe;
  let currentOnPanEnd = onPanEnd;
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
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let lastTime = 0;
  let velocityX = 0;
  let velocityY = 0;

  const syncTouch = () => {
    root.style.touchAction =
      currentDisabled || (!currentOnPan && !currentOnSwipe) ? "auto" : "none";
  };

  const onPointerDown = (event) => {
    if (currentDisabled) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (pointerId !== null) return; // the first pointer owns the gesture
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

  const onPointerUp = (event) => finish(event, false);
  const onPointerCancel = (event) => finish(event, true);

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
    ["onPan", "onSwipe", "onPanEnd", "disabled", "swipeThreshold"],
    (next) => {
      if (next.onPan !== undefined) currentOnPan = next.onPan;
      if (next.onSwipe !== undefined) currentOnSwipe = next.onSwipe;
      if (next.onPanEnd !== undefined) currentOnPanEnd = next.onPanEnd;
      if (next.disabled !== undefined) currentDisabled = Boolean(next.disabled);
      if (next.swipeThreshold !== undefined) currentThreshold = next.swipeThreshold;
      syncTouch();
    },
  );

  return root;
};

export default GestureDetector;