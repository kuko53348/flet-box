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
 * @param {Function} fn - Async function to attempt.
 * @param {number} [retries=3] - Maximum number of retry attempts.
 * @param {number} [delayMs=1000] - Milliseconds to wait between retries.
 * @returns {Promise<*>} Resolves with the function's result on success.
 * @throws {Error} Re-throws the last error when all retries are exhausted.
 *
 * @example
 * const data = await retry(() => fetchData(), 3, 1000);
 */
export const retry = async(fn, retries = 3, delayMs = 1000) => {
  // Floored at zero so a negative/fractional count still reaches the exit
  // instead of recursing forever past it.
  const attempts = Math.max(0, Math.floor(Number(retries)) || 0);
  try {
    return await fn();
  } catch (error) {
    if (attempts === 0) throw error;
    await delay(delayMs);
    return retry(fn, attempts - 1, delayMs);
  }
};

// Default export for importing everything at once
export default { delay, withMinDelay, retry };
