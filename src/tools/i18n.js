/**
 * @file i18n.js
 * @description A dictionary with plural forms and interpolation. The plural
 * category comes from Intl.PluralRules, not from a hand-written parser.
 */

/** Read a dot path out of a nested dictionary. */
const read = (table, key) =>
  String(key)
    .split(".")
    .reduce((acc, part) => (acc === null || acc === undefined ? acc : acc[part]), table);

/**
 * Create a translator over a dictionary of locales.
 *
 * A message is a string, or an object of plural forms ({ one, other, ... })
 * keyed by the categories Intl.PluralRules returns. {name} placeholders
 * are filled from the params; count (or n) also picks the plural form.
 * A missing key returns the key itself, so a gap is visible, never blank.
 *
 * @param {Object.<string, Object>} messages - One nested dictionary per locale.
 * @param {Object} [options]
 * @param {string} [options.locale="en"]
 * @param {string} [options.fallback="en"] - Locale read when the current one lacks the key.
 * @returns {{ t: Function, has: Function, getLocale: Function, setLocale: Function, setMessages: Function }}
 */
export const createI18n = (messages = {}, { locale = "en", fallback = "en" } = {}) => {
  let current = locale;
  let table = messages;

  const pluralRules = () => {
    try {
      return typeof Intl !== "undefined" && Intl.PluralRules ? new Intl.PluralRules(current) : null;
    } catch {
      return null;
    }
  };

  const interpolate = (text, params) =>
    String(text).replace(/\{(\w+)\}/g, (whole, name) =>
      params[name] !== undefined ? String(params[name]) : whole,
    );

  const t = (key, params = {}) => {
    let entry = read(table[current], key);
    if (entry === undefined) entry = read(table[fallback], key);
    if (entry === undefined || entry === null) return String(key);
    const count = params.count !== undefined ? params.count : params.n;
    if (typeof entry === "object") {
      const category =
        count === undefined ? "other" : pluralRules()?.select(Number(count)) ?? "other";
      entry = entry[category] ?? entry.other ?? Object.values(entry)[0];
    }
    return interpolate(entry, params);
  };

  return {
    t,
    has: (key) => read(table[current], key) !== undefined || read(table[fallback], key) !== undefined,
    getLocale: () => current,
    setLocale: (next) => {
      current = next;
    },
    setMessages: (next) => {
      table = next;
    },
  };
};
