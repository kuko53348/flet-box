/**
 * @file keyboard.js
 * @description Page-level keyboard input: one normalized key event stream and a
 *   held-key state shared by every caller.
 *
 * Flet names keys as labels ("Arrow Left", " ", "Numpad 7") while the DOM names
 * them by `key` ("ArrowLeft", " ") and `code` ("ArrowLeft", "Space"). The
 * normalizer accepts both spellings everywhere, so an app written against the
 * Flet vocabulary and a listener written against the DOM agree about the key.
 */

import { guardHandler } from "../utils/errorBoundary.js";

/** Directions and editing keys whose Flet label has spaces. */
const FLET_LABELS = {
  ArrowLeft: "Arrow Left",
  ArrowRight: "Arrow Right",
  ArrowUp: "Arrow Up",
  ArrowDown: "Arrow Down",
  Escape: "Escape",
  Esc: "Escape",
  Enter: "Enter",
  Backspace: "Backspace",
  Delete: "Delete",
  Tab: "Tab",
  Shift: "Shift",
  Control: "Control",
  Alt: "Alt",
  AltGraph: "Alt Graph",
  Meta: "Meta",
  CapsLock: "Caps Lock",
  NumLock: "Num Lock",
  ScrollLock: "Scroll Lock",
  PrintScreen: "Print Screen",
  PageUp: "Page Up",
  PageDown: "Page Down",
  Insert: "Insert",
  Home: "Home",
  End: "End",
  ContextMenu: "Context Menu",
  Pause: "Pause",
  " ": " ",
  Spacebar: " ",
};

/**
 * The Flet label for a DOM keyboard event.
 *
 * Numpad keys are named from `code` because the shifted key of the same
 * physical key ("7" vs "Home") must still arrive as "Numpad 7"; letters are
 * reported upper-case so Shift+A and a are the same physical key, as in Flet.
 *
 * @param {KeyboardEvent} event
 * @returns {string}
 */
export const fletKeyLabel = (event) => {
  const code = String(event.code || "");
  if (code.startsWith("Numpad")) {
    const tail = code.slice("Numpad".length);
    return tail ? `Numpad ${tail}` : "Numpad";
  }
  const key = String(event.key ?? "");
  if (FLET_LABELS[key]) return FLET_LABELS[key];
  if (key.length === 1 && /[a-zA-Z]/.test(key)) return key.toUpperCase();
  return key;
};

/**
 * The normalized keyboard event handed to handlers and subscribers.
 *
 * @param {KeyboardEvent} event
 * @param {"down"|"up"} type
 * @returns {Object} Plain object; never mutates the DOM event.
 */
export const normalizeKeyboardEvent = (event, type) => ({
  type,
  key: String(event.key ?? ""),
  label: fletKeyLabel(event),
  code: String(event.code || ""),
  shift: Boolean(event.shiftKey),
  ctrl: Boolean(event.ctrlKey),
  alt: Boolean(event.altKey),
  meta: Boolean(event.metaKey),
  repeat: Boolean(event.repeat),
  target: event.target ?? null,
  event,
});

/**
 * Subscribe to page-level keyboard down/up events.
 *
 * A page has one keyboard, so the listener lives on `document` and receives
 * every key regardless of what is focused. The returned function removes it.
 *
 * @param {(event: Object) => void} handler
 * @param {Object} [options]
 * @param {"all"|"down"|"up"} [options.type="all"]
 * @param {boolean} [options.preventDefault=false]
 * @param {boolean} [options.stopPropagation=false]
 * @param {boolean} [options.capture=true]
 * @param {EventTarget} [options.target] Defaults to `document`.
 * @returns {() => void}
 */
export const onKeyboard = (handler, options = {}) => {
  if (typeof handler !== "function") return () => {};
  const source =
    options.target || (typeof document !== "undefined" ? document : null);
  if (!source) return () => {};

  const kind = options.type || "all";
  const capture = options.capture !== false;
  const run = guardHandler(
    (event) => {
      if (options.preventDefault) event.preventDefault();
      if (options.stopPropagation) event.stopPropagation();
      handler(normalizeKeyboardEvent(event, event.type === "keyup" ? "up" : "down"));
    },
    { widgetName: "onKeyboard", event: "keyboard" },
  );

  const onDown = (event) => {
    if (kind === "up") return;
    run(event);
  };
  const onUp = (event) => {
    if (kind === "down") return;
    run(event);
  };

  source.addEventListener("keydown", onDown, capture);
  if (kind !== "down") source.addEventListener("keyup", onUp, capture);

  let disposed = false;
  return () => {
    if (disposed) return;
    disposed = true;
    source.removeEventListener("keydown", onDown, capture);
    source.removeEventListener("keyup", onUp, capture);
  };
};

// ---------------------------------------------------------------------------
// Held-key state (`useKeys`)
// ---------------------------------------------------------------------------

/** Held entries keyed by physical key id (code when present, else key). */
const held = new Map();
const watchers = new Set();
let listening = false;

const notify = (entry) => {
  for (const watcher of watchers) {
    try {
      watcher(entry);
    } catch (error) {
      console.error("[useKeys] Watcher error:", error);
    }
  }
};

const releaseEntry = (entry, type = "up") => {
  held.delete(entry.code || entry.key);
  notify({ ...entry, type, repeat: false });
};

/** Installs the single page-lifetime keyboard listener. */
const ensureKeyListener = () => {
  if (listening || typeof document === "undefined" || typeof window === "undefined") return;
  listening = true;

  document.addEventListener(
    "keydown",
    (event) => {
      const entry = normalizeKeyboardEvent(event, "down");
      const id = entry.code || entry.key;
      // A held key fires keydown again for every repeat and with Shift for the
      // same physical key: hold one entry and do not report a second down.
      if (held.has(id) || event.repeat) return;
      held.set(id, entry);
      notify(entry);
    },
    true,
  );

  document.addEventListener(
    "keyup",
    (event) => {
      const entry = normalizeKeyboardEvent(event, "up");
      const id = entry.code || entry.key;
      if (!held.has(id)) return;
      releaseEntry(held.get(id));
    },
    true,
  );

  window.addEventListener("blur", () => {
    for (const entry of [...held.values()]) releaseEntry(entry);
  });
};

/**
 * Matches a query against a held event: DOM key, DOM code, Flet label and the
 * case-insensitive spellings a caller writes by hand all resolve to the key.
 *
 * @param {string} query
 * @param {Object} entry
 * @returns {boolean}
 */
const matchesKey = (query, entry) => {
  const q = String(query);
  if (q === entry.key || q === entry.code || q === entry.label) return true;
  const lower = q.toLowerCase();
  return (
    lower === entry.key.toLowerCase() ||
    lower === entry.code.toLowerCase() ||
    lower === entry.label.toLowerCase()
  );
};

const handle = {
  isDown(query) {
    for (const entry of held.values()) if (matchesKey(query, entry)) return true;
    return false;
  },
  anyDown(...queries) {
    return queries.some((query) => handle.isDown(query));
  },
  held() {
    return [...held.values()].map((entry) => entry.key);
  },
  clear() {
    for (const entry of [...held.values()]) releaseEntry(entry);
  },
  onChange(callback) {
    if (typeof callback !== "function") return () => {};
    watchers.add(callback);
    return () => watchers.delete(callback);
  },
};

/**
 * The shared held-key state for the page.
 *
 * One listener tracks keydown/keyup and clears every held key on window blur,
 * so a key held while the window loses focus does not stay stuck down. The
 * returned handle accepts DOM keys, codes and Flet labels in `isDown`, and
 * `onChange` notifies on every down/up transition (not on key repeats).
 *
 * @returns {{isDown: (query: string) => boolean, anyDown: (...queries: string[]) => boolean, held: () => string[], clear: () => void, onChange: (callback: (event: Object) => void) => () => void}}
 */
export const useKeys = () => {
  ensureKeyListener();
  return handle;
};

export default { onKeyboard, useKeys, fletKeyLabel, normalizeKeyboardEvent };
