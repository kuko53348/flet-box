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

export const memo = (fn) => {
  const cache = new Map();

  const memoized = (...args) => {
    const key = args.map(keyOf).join("|");
    if (cache.has(key)) {
      return cache.get(key);
    }
    const result = fn(...args);
    cache.set(key, result);
    return result;
  };

  memoized.cache = cache;
  return memoized;
};

/**
 * Memoize with custom key generator
 * @param {Function} fn - Function to memoize
 * @param {Function} keyFn - Key generator function
 * @returns {Function} Memoized function
 */
export const memoWithKey = (fn, keyFn) => {
  const cache = new Map();

  const memoized = (...args) => {
    const key = keyFn(...args);
    if (cache.has(key)) {
      return cache.get(key);
    }
    const result = fn(...args);
    cache.set(key, result);
    return result;
  };

  memoized.cache = cache;
  return memoized;
};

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
