// src/tools/object.js
/**
 * True for a plain object literal (or a null-prototype record), the only
 * objects these helpers copy or merge key by key.
 *
 * @param {*} value
 * @returns {boolean}
 */
const isPlainObject = (value) =>
  Boolean(value) &&
  typeof value === "object" &&
  !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype ||
    Object.getPrototypeOf(value) === null);

/**
 * Deep copy of arrays and plain objects.
 *
 * Anything that is not a plain object or an array (a function, a DOM node, a
 * Date, a class instance) is kept by reference: a widget tree or a callback is
 * not data to duplicate. Cycles are preserved, not unrolled forever.
 *
 * @param {*} value - What to copy.
 * @param {WeakMap<Object, *>} [seen] - Copies already made, for cycles.
 * @returns {*} A structurally equal copy.
 */
export const deepClone = (value, seen = new WeakMap()) => {
  if (!value || typeof value !== "object") return value;
  if (seen.has(value)) return seen.get(value);
  if (Array.isArray(value)) {
    const copy = [];
    seen.set(value, copy);
    value.forEach((item, index) => {
      copy[index] = deepClone(item, seen);
    });
    return copy;
  }
  if (!isPlainObject(value)) return value;
  const copy = Object.getPrototypeOf(value) === null ? Object.create(null) : {};
  seen.set(value, copy);
  for (const [key, item] of Object.entries(value)) {
    copy[key] = deepClone(item, seen);
  }
  return copy;
};

/**
 * Recursively merges plain objects. `target` is not mutated: a new object is
 * returned, so a defaults record can be merged into a saved one safely.
 *
 * Nested plain objects merge key by key; every other value (including an
 * array) from a later source replaces what was there.
 *
 * @param {Object} target - The base record.
 * @param {...Object} sources - Records merged over it, in order.
 * @returns {Object} The merged copy.
 */
export const deepMerge = (target, ...sources) => {
  const out = isPlainObject(target) ? { ...target } : {};
  for (const source of sources) {
    if (!isPlainObject(source)) continue;
    for (const [key, value] of Object.entries(source)) {
      out[key] =
        isPlainObject(value) && isPlainObject(out[key])
          ? deepMerge(out[key], value)
          : value;
    }
  }
  return out;
};

export default { deepClone, deepMerge };
