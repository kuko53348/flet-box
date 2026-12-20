// src/components/flet-box/tools/delay.js

/**
 * Delay execution for a specified number of milliseconds.
 *
 * @param {number} ms - Number of milliseconds to wait.
 * @returns {Promise<void>} A promise that resolves after the delay.
 *
 * @example
 * await delay(1000);
 * console.log('After 1 second');
 */
export const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Ensures a promise takes at least `minMs` milliseconds to resolve.
 * Useful for preventing UI flicker when async operations complete too quickly.
 *
 * @param {Promise<*>} promise - The promise to execute.
 * @param {number} [minMs=500] - Minimum display time in milliseconds.
 * @returns {Promise<*>} Resolves with the promise result after at least `minMs` ms.
 *
 * @example
 * const data = await withMinDelay(fetchData(), 800);
 */
export const withMinDelay = async(promise, minMs = 500) => {
  // Settle the work into a value instead of letting its rejection race the
  // timer: the minimum is a display promise, so a failure has to be shown for
  // the same time a success would be, and then rethrown unchanged.
  const settled = Promise.resolve(promise).then(
    (value) => ({ ok: true, value }),
    (error) => ({ ok: false, error }),
  );
  const [outcome] = await Promise.all([settled, delay(minMs)]);
  if (!outcome.ok) throw outcome.error;
  return outcome.value;
};

/**
 * Retries an async operation up to `retries` times with a delay between attempts.
 * Throws the last encountered error if all retries are exhausted.
 *
 * The delay can back off: `{ factor: 2 }` doubles the wait after every attempt
 * and `maxDelay` caps it. With no options the wait is constant, which is the
 * behaviour callers already had.
 *
 * @param {Function} fn - Async function to attempt.
 * @param {number} [retries=3] - Maximum number of retry attempts.
 * @param {number} [delayMs=1000] - Milliseconds to wait between retries.
 * @param {Object} [options={}] - Backoff options.
 * @param {number} [options.factor=1] - Multiplier applied to the wait after each failed attempt.
 * @param {number} [options.maxDelay=Infinity] - Ceiling for the wait.
 * @returns {Promise<*>} Resolves with the function's result on success.
 * @throws {Error} Re-throws the last error when all retries are exhausted.
 *
 * @example
 * const data = await retry(() => fetchData(), 3, 1000);
 * const slow = await retry(() => fetchData(), 4, 200, { factor: 2, maxDelay: 2000 });
 */
export const retry = async(fn, retries = 3, delayMs = 1000, options = {}) => {
  // Floored at zero so a negative/fractional count still reaches the exit
  // instead of recursing forever past it.
  const attempts = Math.max(0, Math.floor(Number(retries)) || 0);
  // A factor below 1 would shrink the wait to nothing; the default is constant.
  const factor = Math.max(1, Number(options.factor) || 1);
  const maxDelay = Number.isFinite(options.maxDelay)
    ? Math.max(0, options.maxDelay)
    : Infinity;
  let wait = Math.max(0, Number(delayMs) || 0);
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (error) {
      if (attempt >= attempts) throw error;
      await delay(Math.min(wait, maxDelay));
      wait *= factor;
    }
  }
};

// Default export for importing everything at once
export default { delay, withMinDelay, retry };
