// tools/memo.js

/**
 * Memoize a function (cache results)
 * @param {Function} fn - Function to memoize
 * @returns {Function} Memoized function
 * @example
 * const expensiveFn = memo((n) => { ... })
 */
/**
 * Cache key for one argument list: JSON where it can be, explicit elsewhere.
 * `undefined`, functions (including live Ram values, read through their
 * current value) and circular/BigInt args must never collide into the same
 * `"[null]"`-shaped key the way a bare `JSON.stringify(args)` made them.
 *
 * @param {*} value - One argument.
 * @returns {string} Its key fragment.
 */
const keyOf = (value) => {
  if (value === undefined) return "u:";
  if (typeof value === "function") {
    try {
      return `f:${keyOf(value())}`;
    } catch {
      return "f:?";
    }
  }
  if (value && typeof value === "object" && value._isReactive) {
    return `r:${keyOf(value._value ?? value.valueOf?.())}`;
  }
  try {
    const text = JSON.stringify(value);
    return text === undefined ? `s:${String(value)}` : `j:${text}`;
  } catch {
    return `s:${String(value)}`;
  }
};

/**
 * The shared body of `memo` and `memoWithKey`.
 *
 * `maxSize` bounds the cache (oldest entry first) and `ttl` retires an entry
 * after that many milliseconds. With no options the cache is unbounded and
 * never expires, which is what both functions always did.
 *
 * @param {Function} fn - Function to memoize.
 * @param {Function} keyFn - Builds the cache key from the call arguments.
 * @param {{ maxSize?: number, ttl?: number }} [options]
 * @returns {Function} The memoized function, with its `cache` exposed.
 */
const createMemo = (fn, keyFn, options = {}) => {
  const cache = new Map();
  const stamps = new Map();
  const maxSize = Math.max(0, Math.floor(Number(options.maxSize)) || 0);
  const ttl = Math.max(0, Number(options.ttl) || 0);

  const memoized = (...args) => {
    const key = keyFn(...args);
    if (cache.has(key)) {
      if (!ttl || Date.now() - stamps.get(key) < ttl) return cache.get(key);
      cache.delete(key);
      stamps.delete(key);
    }
    const result = fn(...args);
    // Make room before inserting, so the cache never holds maxSize + 1.
    while (maxSize && cache.size >= maxSize) {
      const oldest = cache.keys().next().value;
      cache.delete(oldest);
      stamps.delete(oldest);
    }
    cache.set(key, result);
    stamps.set(key, Date.now());
    return result;
  };

  memoized.cache = cache;
  return memoized;
};

export const memo = (fn, options) =>
  createMemo(fn, (...args) => args.map(keyOf).join("|"), options);

/**
 * Memoize with custom key generator
 * @param {Function} fn - Function to memoize
 * @param {Function} keyFn - Key generator function
 * @param {{ maxSize?: number, ttl?: number }} [options] - Same bounds as `memo`.
 * @returns {Function} Memoized function
 */
export const memoWithKey = (fn, keyFn, options) =>
  createMemo(fn, keyFn, options);

/**
 * Clear memo cache
 * @param {Function} memoizedFn - Memoized function
 */
export const clearMemo = (memoizedFn) => {
  if (memoizedFn.cache) {
    memoizedFn.cache.clear();
  }
};

export default { memo, memoWithKey, clearMemo };
