// src/tools/number.js
/**
 * Keeps a number inside `[low, high]`.
 *
 * The bounds are ordered first: a caller that passes them reversed
 * (`clamp(x, 10, 0)`) gets the same range instead of a value outside it.
 *
 * @param {number} value - The value to clamp.
 * @param {number} low - One end of the range.
 * @param {number} high - The other end.
 * @returns {number} `value`, or the nearest bound.
 */
export const clamp = (value, low, high) => {
  const lo = Math.min(low, high);
  const hi = Math.max(low, high);
  return Math.min(hi, Math.max(lo, value));
};

/**
 * Formats a number with the platform's own `Intl.NumberFormat`, re-trying the
 * raw value when the locale or an option is not understood.
 *
 * @param {number} value - The number (or numeric string) to format.
 * @param {Object} [options] - `locale` plus any `Intl.NumberFormat` option
 *   (`maximumFractionDigits`, `style`, `currency`, `notation`, …).
 * @returns {string}
 */
export const formatNumber = (value, { locale, ...options } = {}) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value ?? "");
  try {
    return new Intl.NumberFormat(locale, options).format(n);
  } catch {
    // An unknown locale or option is the caller's typo, not a crash.
    return String(n);
  }
};

/** Byte units for `formatBytes`, largest last. */
const BYTE_UNITS = ["B", "KB", "MB", "GB", "TB", "PB"];

/**
 * Human-readable byte size (`1536` → `"1.5 KB"`).
 *
 * @param {number} bytes - The size in bytes.
 * @param {Object} [options]
 * @param {number} [options.decimals=1] - Fraction digits past the unit (none for plain bytes).
 * @param {number} [options.base=1024] - 1024 for binary units, 1000 for SI.
 * @param {string} [options.locale] - Locale for the number part.
 * @returns {string}
 */
export const formatBytes = (bytes, { decimals = 1, base = 1024, locale } = {}) => {
  const n = Number(bytes);
  if (!Number.isFinite(n)) return String(bytes ?? "");
  const sign = n < 0 ? "-" : "";
  let value = Math.abs(n);
  let unit = 0;
  while (value >= base && unit < BYTE_UNITS.length - 1) {
    value /= base;
    unit++;
  }
  const digits = unit === 0 ? 0 : Math.max(0, decimals);
  const text = formatNumber(value, { locale, maximumFractionDigits: digits });
  return `${sign}${text} ${BYTE_UNITS[unit]}`;
};

export default { clamp, formatNumber, formatBytes };
