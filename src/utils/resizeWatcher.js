/**
 * @file resizeWatcher.js
 * @description One ResizeObserver for the whole app, with a per-element
 * subscription and an unsubscribe that also stops observing.
 */

let observer = null;
const callbacks = new Map();

const ensureObserver = () => {
  if (observer) return observer;
  observer = new ResizeObserver((entries) => {
    for (const entry of entries) {
      const callback = callbacks.get(entry.target);
      if (callback) callback(entry);
    }
  });
  return observer;
};

/**
 * Watch one element. The returned function is idempotent and, when the last
 * element stops watching, disconnects the shared observer too.
 *
 * @param {Element} element
 * @param {(entry: ResizeObserverEntry) => void} callback
 * @returns {() => void}
 */
/** Internal diagnostic for the guards: how many elements are observed right now. */
export const _debugResizeWatcherCount = () => callbacks.size;

export const watchResize = (element, callback) => {
  if (!element || typeof callback !== "function") return () => {};
  if (typeof ResizeObserver === "undefined") return () => {};
  callbacks.set(element, callback);
  ensureObserver().observe(element);
  return () => {
    if (!callbacks.has(element)) return;
    callbacks.delete(element);
    if (observer) observer.unobserve(element);
    if (callbacks.size === 0 && observer) {
      observer.disconnect();
      observer = null;
    }
  };
};
