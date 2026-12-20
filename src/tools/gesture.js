/**
 * @file gesture.js
 * @description One drag primitive for sheets and anything that follows a
 * pointer: start, move, end, with the distance and the velocity the release
 * needs to tell a flick from a slow drag.
 */

/**
 * Track a drag that starts on the given element.
 *
 * Pointer events are the normal input (mouse, touch and pen at once); a
 * synthetic mouse or touch event that arrives without its pointer event still
 * starts a drag, which is what the tests send and an old engine needs. The
 * move and up listeners live on the document, so a drag keeps working when it
 * leaves the element. Coordinates are read on one axis; delta is signed from
 * the start, velocity is in units per millisecond over the last leg, and
 * direction is its sign.
 *
 * @param {HTMLElement} element - Where the drag starts.
 * @param {Object} [options]
 * @param {"x"|"y"} [options.axis="y"]
 * @param {(info: { start: number, current: number, delta: number }) => void} [options.onStart]
 * @param {(info: { start: number, current: number, delta: number }) => void} [options.onMove]
 * @param {(info: { start: number, current: number, delta: number, distance: number, velocity: number, direction: number }) => void} [options.onEnd]
 * @returns {() => void} Stops tracking (idempotent).
 */
export const trackDrag = (element, { axis = "y", onStart, onMove, onEnd } = {}) => {
  if (!element || typeof element.addEventListener !== "function") return () => {};
  const coordinate = (event) => {
    const point = event.touches && event.touches[0] ? event.touches[0] : event;
    return axis === "x" ? point.clientX : point.clientY;
  };
  let start = 0;
  let last = 0;
  let lastAt = 0;
  let velocity = 0;
  let tracking = false;
  // A real pointer gesture emits pointerdown before mousedown/touchstart; the
  // later ones belong to the same drag and must not start a second one.
  let fromPointer = false;

  const release = () => {
    document.removeEventListener("pointermove", handleMove);
    document.removeEventListener("pointerup", handleUp);
    document.removeEventListener("pointercancel", handleUp);
    document.removeEventListener("mousemove", handleMove);
    document.removeEventListener("mouseup", handleUp);
    document.removeEventListener("touchmove", handleMove);
    document.removeEventListener("touchend", handleUp);
    document.removeEventListener("touchcancel", handleUp);
  };

  const handleMove = (event) => {
    if (!tracking) return;
    const current = coordinate(event);
    const now = Number(event.timeStamp) || performance.now();
    const elapsed = Math.max(1, now - lastAt);
    // The last leg decides the flick: a fast release carries the gesture on.
    velocity = (current - last) / elapsed;
    last = current;
    lastAt = now;
    if (typeof onMove === "function") {
      onMove({ start, current, delta: current - start });
    }
  };

  const handleUp = (event) => {
    if (!tracking) return;
    tracking = false;
    fromPointer = false;
    release();
    const current = coordinate(event);
    const delta = current - start;
    if (typeof onEnd === "function") {
      onEnd({
        start,
        current,
        delta,
        distance: Math.abs(delta),
        velocity,
        direction: Math.sign(delta),
      });
    }
  };

  const begin = (event, family) => {
    tracking = true;
    start = coordinate(event);
    last = start;
    lastAt = Number(event.timeStamp) || performance.now();
    velocity = 0;
    if (family === "pointer") {
      document.addEventListener("pointermove", handleMove);
      document.addEventListener("pointerup", handleUp);
      document.addEventListener("pointercancel", handleUp);
    } else if (family === "touch") {
      document.addEventListener("touchmove", handleMove, { passive: false });
      document.addEventListener("touchend", handleUp);
      document.addEventListener("touchcancel", handleUp);
    } else {
      document.addEventListener("mousemove", handleMove);
      document.addEventListener("mouseup", handleUp);
    }
    if (typeof onStart === "function") onStart({ start, current: start, delta: 0 });
  };

  const handlePointerDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    fromPointer = true;
    begin(event, "pointer");
  };
  const handleMouseDown = (event) => {
    if (fromPointer || tracking || event.button !== 0) return;
    begin(event, "mouse");
  };
  const handleTouchStart = (event) => {
    if (fromPointer || tracking) return;
    begin(event, "touch");
  };

  element.addEventListener("pointerdown", handlePointerDown);
  element.addEventListener("mousedown", handleMouseDown);
  element.addEventListener("touchstart", handleTouchStart, { passive: true });

  return () => {
    tracking = false;
    element.removeEventListener("pointerdown", handlePointerDown);
    element.removeEventListener("mousedown", handleMouseDown);
    element.removeEventListener("touchstart", handleTouchStart);
    release();
  };
};
