/**
 * afterTransition.js - Run something when an element's CSS transition ends.
 *
 * The usual shape is a `setTimeout` tuned to a hardcoded duration, and it goes
 * stale the moment the stylesheet changes: a theme, a reduced-motion override,
 * a widget that animates faster than the number someone typed. The event is
 * the truth; the timer is only the fallback for the cases where no transition
 * runs at all (the element is hidden, the property did not change).
 *
 * It imports nothing: it is a pure helper over an element.
 */

/**
 * Calls `callback` once after `element`'s transition settles.
 *
 * @param {HTMLElement} element - The element whose transition to watch.
 * @param {() => void} callback - Runs once, after the transition or the fallback.
 * @returns {() => void} Cancel function: removes the listeners and the fallback
 *   without running the callback.
 */
export const afterTransition = (element, callback) => {
  let settled = false;
  let fallback = null;

  const cleanup = () => {
    element.removeEventListener("transitionend", onEnd);
    element.removeEventListener("transitioncancel", onEnd);
    if (fallback !== null) clearTimeout(fallback);
  };

  const finish = () => {
    if (settled) return;
    settled = true;
    cleanup();
    if (callback) callback();
  };

  const onEnd = (event) => {
    // transitionend bubbles: a child's transition is not this element's.
    if (event.target === element) finish();
  };

  element.addEventListener("transitionend", onEnd);
  element.addEventListener("transitioncancel", onEnd);

  // The longest duration in the shorthand decides when the fallback fires.
  // A duration can be a list ("0.3s, 0.3s") and either unit.
  const durations = String(getComputedStyle(element).transitionDuration || "0s")
    .split(",")
    .map((value) => {
      const text = value.trim();
      const number = parseFloat(text) || 0;
      return /ms\s*$/.test(text) ? number : number * 1000;
    });
  fallback = setTimeout(finish, Math.max(0, ...durations) + 50);

  return () => {
    if (settled) return;
    settled = true;
    cleanup();
  };
};
