// utils/uiPrefs.js
/**
 * @file uiPrefs.js
 * Appearance preferences for the framework's own chrome: icon pack, sidebar
 * ("Navigation bar"), AppBar and tab bar themes. They are stored in
 * `localStorage` and mirrored onto `<body data-…>` so CSS (the icon fonts)
 * and the navigation widgets agree, survive a reload and repaint live when
 * the Settings screen changes them.
 *
 * Internal module: the Settings screen and the navigation read it directly.
 */

const STORAGE_KEY = "fletbox-ui";

const DEFAULTS = Object.freeze({
  icons: "filled",
  nav: "solid",
  appbar: "solid",
  // The rounded pill is the framework default: a bar inset from the
  // edges, with its own surface (solid stays available per app).
  bartheme: "floating",
});

const VALID = {
  icons: ["filled", "rounded", "rounded-medium", "outlined", "sharp"],
  nav: ["solid", "glass", "rounded"],
  appbar: ["solid", "glass", "neon", "floating"],
  bartheme: ["solid", "glass", "neon", "floating", "bounce", "spotlight", "neon-wave"],
};

const listeners = new Set();

const readStored = () => {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
};

const sanitize = (raw) => {
  const next = { ...DEFAULTS };
  for (const key of Object.keys(DEFAULTS)) {
    if (raw && VALID[key].includes(raw[key])) next[key] = raw[key];
  }
  return next;
};

let prefs = sanitize(readStored());

const persist = () => {
  try {
    if (typeof localStorage !== "undefined") localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage unavailable (private mode): the session keeps the change.
  }
};

/** Mirror the preferences onto the document body for CSS selectors. */
export const applyUiPrefs = () => {
  if (typeof document === "undefined" || !document.body) return;
  const data = document.body.dataset;
  for (const key of Object.keys(DEFAULTS)) {
    if (prefs[key]) data[key] = prefs[key];
    else delete data[key];
  }
};

/** Current appearance preference value. */
export const getUiPref = (key) => prefs[key] ?? DEFAULTS[key];

/** Snapshot of every appearance preference. */
export const getUiPrefs = () => ({ ...prefs });

/**
 * Change one preference: persists it, updates the body attribute and notifies
 * the chrome widgets so the change is seen without a reload.
 *
 * @param {string} key
 * @param {string} value
 */
export const setUiPref = (key, value) => {
  if (!(key in DEFAULTS) || !VALID[key].includes(value)) return;
  if (prefs[key] === value) {
    applyUiPrefs();
    return;
  }
  prefs = { ...prefs, [key]: value };
  persist();
  applyUiPrefs();
  for (const listener of [...listeners]) listener(prefs, key);
};

/**
 * Subscribe to appearance changes.
 *
 * @param {(prefs: Object, changedKey: string) => void} listener
 * @returns {() => void} unsubscribe
 */
export const subscribeUiPrefs = (listener) => {
  listeners.add(listener);
  return () => listeners.delete (listener);
};

// Apply on import so a reload paints the stored pack before any widget mounts.
if (typeof document !== "undefined") {
  if (document.body) applyUiPrefs();
  else
    document.addEventListener("DOMContentLoaded", applyUiPrefs, { once: true });
}
