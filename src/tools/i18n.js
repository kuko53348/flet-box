/**
 * @file i18n.js
 * @description A dictionary with plural forms and interpolation. The plural
 * category comes from Intl.PluralRules, not from a hand-written parser.
 */
import {
  createLiveValue,
  requestStructuralRefresh,
} from "../widget-factory/reactiveValue.js";

/** One structural key per translator instance, so screens can react live. */
let instanceSeq = 0;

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
 * @returns {{ t: Function, has: Function, getLocale: Function, setLocale: Function, setMessages: Function, subscribe: Function, live: Function }}
 */
export const createI18n = (messages = {}, { locale = "en", fallback = "en" } = {}) => {
  let current = locale;
  let table = messages;
  const listeners = new Set();
  const instanceKey = `__fb_i18n_${++instanceSeq}`;

  const notify = () => {
    for (const listener of [...listeners]) {
      try {
        listener(current);
      } catch {
        // A listener's own failure is reported where it updates a widget.
      }
    }
    // A component that coerced a live value inside its render needs the app
    // re-rendered; a prop binding already patched itself surgically.
    requestStructuralRefresh(instanceKey);
  };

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

  /**
   * Subscribes to locale or dictionary changes.
   *
   * @param {(locale: string) => void} listener
   * @returns {() => void} Unsubscribe.
   */
  const subscribe = (listener) => {
    if (typeof listener !== "function") return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  /**
   * A reactive translation to pass straight into a prop:
   * `Text({ text: i18n.live("greeting", { name }) })`. The widget patches
   * itself when the locale or dictionary changes, with no manual rebuild.
   *
   * @param {string} messageKey
   * @param {Object} [params]
   * @returns {string} The live value (coerces to the current translation).
   */
  const live = (messageKey, params = {}) => {
    const snapshot = params && typeof params === "object" ? { ...params } : {};
    return createLiveValue(
      () => t(messageKey, snapshot),
      subscribe,
      instanceKey,
    );
  };

  return {
    t,
    has: (key) => read(table[current], key) !== undefined || read(table[fallback], key) !== undefined,
    getLocale: () => current,
    setLocale: (next) => {
      if (next === current) return;
      current = next;
      notify();
    },
    setMessages: (next) => {
      table = next;
      notify();
    },
    subscribe,
    live,
  };
};
