// tools/string.js
import { resolveReactive } from "../widget-factory/reactiveValue.js";

// Every argument is read through the reactive protocol first: a live Ram
// value is a function, and `fn.startsWith` threw where the plain string did
// not. Nullish input reads as the empty string instead of throwing.
const text = (value) => {
  const resolved = resolveReactive(value);
  return resolved == null ? "" : String(resolved);
};

export const startsWith = (str, prefix) => text(str).startsWith(text(prefix));
export const endsWith = (str, suffix) => text(str).endsWith(text(suffix));
export const includes = (str, substr) => text(str).includes(text(substr));
export const split = (str, separator) => text(str).split(resolveReactive(separator));
export const join = (arr, separator) => {
  const list = resolveReactive(arr);
  const resolvedSeparator = resolveReactive(separator);
  // A nullish separator means the default ",", not an empty join.
  const sep = resolvedSeparator == null ? undefined : String(resolvedSeparator);
  return (Array.isArray(list) ? list : [])
    .map((item) => {
      const resolved = resolveReactive(item);
      return resolved == null ? "" : String(resolved);
    })
    .join(sep);
};
export const trim = (str) => text(str).trim();

/**
 * Capitalize first letter of a string
 * @param {string} str - Input string
 * @returns {string} Capitalized string
 * @example capitalize('hello') // "Hello"
 */
export const capitalize = (str) => {
  const value = text(str);
  if (!value) return "";
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
};

/**
 * Capitalize each word in a string
 * @param {string} str - Input string
 * @returns {string} String with each word capitalized
 * @example capitalizeWords('hello world') // "Hello World"
 */
export const capitalizeWords = (str) => {
  const value = text(str);
  if (!value) return "";
  // Whitespace runs (spaces, tabs, newlines) are separators and survive
  // untouched; only the words between them are capitalized.
  return value
    .split(/(\s+)/)
    .map((part) => (/^\s+$/.test(part) ? part : capitalize(part)))
    .join("");
};

/**
 * Convert string to lowercase
 * @param {string} str - Input string
 * @returns {string} Lowercase string
 */
export const lowerCase = (str) => {
  const value = text(str);
  if (!value) return "";
  return value.toLowerCase();
};

/**
 * Convert string to uppercase
 * @param {string} str - Input string
 * @returns {string} Uppercase string
 */
export const upperCase = (str) => {
  const value = text(str);
  if (!value) return "";
  return value.toUpperCase();
};

/**
 * Reverse a string
 * @param {string} str - Input string
 * @returns {string} Reversed string
 * @example reverse('hello') // "olleh"
 */
export const reverseString = (str) => {
  const value = text(str);
  if (!value) return "";
  // Code points, not UTF-16 units: splitting on "" reversed lone surrogates
  // and broke every character outside the BMP.
  return [...value].reverse().join("");
};

/**
 * Truncate string to max length
 * @param {string} str - Input string
 * @param {number} length - Max length
 * @param {string} suffix - Suffix to add (default: '...')
 * @returns {string} Truncated string
 */
export const truncate = (str, length = 50, suffix = "...") => {
  const value = text(str);
  if (!value) return "";
  const limit = Number(resolveReactive(length));
  const max = Number.isFinite(limit) && limit >= 0 ? Math.floor(limit) : 50;
  if (value.length <= max) return value;
  return value.slice(0, max) + text(suffix);
};

export default {
  capitalize,
  capitalizeWords,
  lowerCase,
  upperCase,
  reverseString,
  truncate,
};
