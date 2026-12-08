// tools/array.js
import { resolveReactive } from "../widget-factory/reactiveValue.js";

const listOf = (value) => {
  const resolved = resolveReactive(value);
  return Array.isArray(resolved) ? resolved : [];
};

/**
 * Shuffle an array (Fisher-Yates)
 * @param {Array} arr - Input array
 * @returns {Array} New shuffled array
 * @example shuffle([1,2,3,4,5]) // [3,1,5,2,4]
 */
export const shuffle = (arr) => {
  const result = [...listOf(arr)];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

/**
 * Reverse an array
 * @param {Array} arr - Input array
 * @returns {Array} New reversed array
 * @example reverse([1,2,3,4]) // [4,3,2,1]
 */
export const reverse = (arr) => {
  return [...listOf(arr)].reverse();
};

/**
 * Sort array by key or custom function
 * @param {Array} arr - Input array
 * @param {string|Function} by - Key to sort by or sort function
 * @param {string} order - 'asc' or 'desc' (default: 'asc')
 * @returns {Array} New sorted array
 * @example sort(users, 'name')
 * @example sort(users, (a,b) => a.age - b.age)
 */
export const sort = (arr, by, orderInput = "asc") => {
  const result = [...listOf(arr)];
  by = resolveReactive(by);
  const order = resolveReactive(orderInput);

  if (typeof by === "function") {
    result.sort(by);
  } else if (typeof by === "string") {
    result.sort((a, b) => {
      const aVal = a?.[by];
      const bVal = b?.[by];
      if (typeof aVal === "number") {
        return order === "asc" ? aVal - bVal : bVal - aVal;
      }
      const cmp = String(aVal).localeCompare(String(bVal));
      return order === "asc" ? cmp : - cmp;
    });
  } else {
    result.sort();
  }

  // The string-key comparator above already inverts for "desc"; only the
  // function and default branches still need the final reverse.
  return order === "desc" && typeof by !== "string" ? result.reverse() : result;
};

/**
 * Get unique values from array
 * @param {Array} arr - Input array
 * @param {string} key - Optional key for objects
 * @returns {Array} Array with unique values
 */
export const unique = (arr, key = null) => {
  const list = listOf(arr);
  key = resolveReactive(key);
  if (key) {
    const seen = new Set();
    return list.filter((item) => {
      const value = item?.[key];
      if (seen.has(value)) return false;
      seen.add(value);
      return true;
    });
  }
  return [...new Set(list)];
};

/**
 * Chunk array into smaller arrays
 * @param {Array} arr - Input array
 * @param {number} size - Chunk size
 * @returns {Array} Array of chunks
 * @example chunk([1,2,3,4,5], 2) // [[1,2], [3,4], [5]]
 */
export const chunk = (arr, size) => {
  const list = listOf(arr);
  const step = Math.max(1, Math.floor(Number(resolveReactive(size))) || 0);
  const result = [];
  for (let i = 0; i < list.length; i += step) {
    result.push(list.slice(i, i + step));
  }
  return result;
};

export default { shuffle, reverse, sort, unique, chunk };
