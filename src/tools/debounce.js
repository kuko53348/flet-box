// tools/debounce.js

/**
 * debounce.js - Timing wrappers for callbacks that fire too often.
 *
 * A resize, a keystroke, a storage write: the platform has no opinion about how
 * often a handler runs, and the handler usually does. Both wrappers return a
 * function carrying `cancel()` (drop the pending call) and `flush()` (run it
 * now), so a teardown can settle what is pending instead of leaving a timer
 * behind that fires into a dead widget.
 *
 * @module tools/debounce
 */

/**
 * Runs `fn` once, `wait` ms after the last call.
 *
 * @param {Function} fn - The callback.
 * @param {number} [wait=300] - Quiet period in milliseconds.
 * @returns {Function & { cancel: () => void, flush: () => void }} The wrapped
 *   callback. `cancel()` drops the pending call; `flush()` runs it immediately.
 *
 * @example
 * const save = debounce(() => saveData("draft", text), 400);
 * input.oninput = save;       // at most one write per pause
 * save.flush();              // on teardown: do not lose the last edit
 */
export const debounce = (fn, wait = 300) => {
  const delay = Math.max(0, Number(wait) || 0);
  let timer = null;
  let lastArgs = [];

  const run = () => {
    timer = null;
    const args = lastArgs;
    lastArgs = [];
    fn(...args);
  };

  const debounced = (...args) => {
    lastArgs = args;
    if (timer !== null) clearTimeout(timer);
    timer = setTimeout(run, delay);
  };

  debounced.cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    lastArgs = [];
  };

  debounced.flush = () => {
    if (timer === null) return;
    clearTimeout(timer);
    run();
  };

  return debounced;
};

/**
 * Runs `fn` at most once per `wait` ms: immediately on the leading edge, and
 * once more with the latest arguments on the trailing edge.
 *
 * @param {Function} fn - The callback.
 * @param {number} [wait=300] - Minimum interval in milliseconds.
 * @returns {Function & { cancel: () => void }} The wrapped callback.
 *
 * @example
 * const onResize = throttle(() => layout(), 100);
 * window.addEventListener("resize", onResize);
 */
export const throttle = (fn, wait = 300) => {
  const delay = Math.max(0, Number(wait) || 0);
  let last = 0;
  let timer = null;
  let lastArgs = [];

  const call = (args) => {
    last = Date.now();
    fn(...args);
  };

  const throttled = (...args) => {
    lastArgs = args;
    const remaining = delay - (Date.now() - last);
    if (remaining <= 0) {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      call(args);
      return;
    }
    if (timer === null) {
      timer = setTimeout(() => {
        timer = null;
        call(lastArgs);
      }, remaining);
    }
  };

  throttled.cancel = () => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    lastArgs = [];
  };

  return throttled;
};
