/**
 * @file intersection.js
 * @description One entry point for "when this element appears", so a screen
 * does not write its own IntersectionObserver.
 */

/**
 * Observe `target` and call `callback` with every intersection entry.
 *
 * Without an IntersectionObserver (a non-browser host, an old engine) the
 * callback runs once with an intersecting entry, so "show it" is the fallback
 * instead of "never".
 *
 * @param {Element} target
 * @param {(entry: IntersectionObserverEntry, observer?: IntersectionObserver) => void} callback
 * @param {{ root?: Element|null, rootMargin?: string, threshold?: number|number[] }} [options]
 * @returns {() => void} Disconnects the observer (idempotent).
 */
export const observeIntersection = (target, callback, options = {}) => {
  if (!target || typeof target.nodeType === "undefined") return () => {};
  if (typeof IntersectionObserver === "undefined") {
    if (typeof callback === "function") {
      callback({ target, isIntersecting: true, intersectionRatio: 1 });
    }
    return () => {};
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (typeof callback === "function") callback(entry, observer);
    }
  }, options);
  observer.observe(target);
  return () => observer.disconnect();
};
