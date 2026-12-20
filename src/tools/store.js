// tools/store.js

/**
 * store.js - A persistent key/value store with subscribers.
 *
 * Five of the eight FletBox apps audited (and one seven times over) hand-write
 * the same module: read `Storage`, merge defaults, `set`/`patch`, save, notify
 * listeners. Each one answers "storage is full / private mode / the value is
 * null" differently. This is that module, once.
 *
 * It is built on `useState`, so a widget can bind to the store the same way it
 * binds to any state key: `prefs.value("quality")` is a live reactive value.
 *
 * @module tools/store
 */

import { useState } from "./useState.js";
import { getDataSync, saveData } from "../services/Storage.js";
import { createReactiveValue } from "../widget-factory/reactiveValue.js";
import { debounce } from "./debounce.js";

/**
 * Creates (or reuses) a persistent store.
 *
 * @param {string} key - Storage key and state key. Two calls with the same key
 *   share one store.
 * @param {Object} [defaults={}] - Values a missing or partial stored object is
 *   merged into.
 * @param {object} [options]
 * @param {boolean} [options.persist=true] - Write changes to `Storage`.
 * @param {number} [options.wait=120] - Debounce for the write, in ms. Call
 *   `flush()` on teardown to settle a pending one.
 * @returns {{
 *   get: (key?: string) => *,
 *   set: (key: string, value: *) => void,
 *   patch: (values: Object) => void,
 *   reset: () => void,
 *   subscribe: (callback: (state: Object, previous: Object) => void) => () => void,
 *   value: (key: string) => *,
 *   flush: () => void,
 * }}
 *
 * @example
 * const prefs = createStore("app.prefs", { quality: "auto", muted: false });
 * prefs.set("quality", "1080");
 * prefs.subscribe((next, prev) => paint(next));
 * Switch({ checked: prefs.value("muted"), onToggle: () => prefs.set("muted", !prefs.get("muted")) });
 */
export const createStore = (key, defaults = {}, options = {}) => {
  if (!key || typeof key !== "string") {
    throw new Error("createStore: a string key is required");
  }
  const { persist = true, wait = 120 } = options;
  const base = defaults && typeof defaults === "object" ? defaults : {};

  // Hydrate once per key: if the state key already lives in RAM (a second
  // createStore, an HMR reload) the RAM value is newer than the disk and wins.
  const stored = persist ? getDataSync(key) : null;
  const initial = {
    ...base,
    ...(stored && typeof stored === "object" ? stored : {}),
  };

  const [state, setState, subscribeState] = useState(key, initial);

  const snapshot = () => {
    const current = state();
    return current && typeof current === "object" ? current : {};
  };

  const get = (prop) =>
    prop === undefined ? snapshot() : snapshot()[prop];

  const set = (prop, value) =>
    setState((previous) => ({ ...(previous || {}), [prop]: value }));

  const patch = (values) =>
    setState((previous) => ({ ...(previous || {}), ...(values || {}) }));

  const reset = () => setState({ ...base });

  // One list of subscribers: the persistence write and the app's own callbacks.
  const persistNow = () => {
    if (persist) saveData(key, snapshot());
  };
  const persistSoon = debounce(persistNow, wait);
  subscribeState(persistSoon);

  const subscribe = (callback) => {
    if (typeof callback !== "function") return () => {};
    return subscribeState((next, previous) => callback(next, previous));
  };

  // A live value for one key: pass it into a widget prop and the engine binds
  // that widget to the store's state key.
  const value = (prop) => createReactiveValue(() => get(prop), key);

  return {
    get,
    set,
    patch,
    reset,
    subscribe,
    value,
    flush: () => persistSoon.flush(),
  };
};

/**
 * The one-value version of createStore: state that survives a reload.
 *
 * Hydrates from Storage on first use (a stored value wins over the initial,
 * primitives included) and writes back debounced on every change. The value
 * is the same callable reactive value useState returns, so passing it into a
 * widget prop binds that widget to the key.
 *
 * @param {string} key - Storage key.
 * @param {*} initial - Used when nothing is stored yet.
 * @param {{ persist?: boolean, wait?: number }} [options]
 * @returns {[Function, (next: *|Function) => void, Function]} value, setter, subscribe.
 */
export const usePersistedState = (key, initial, options = {}) => {
  const { persist = true, wait = 120 } = options;
  const stored = persist ? getDataSync(key) : null;
  const [state, setState, subscribeState] = useState(
    key,
    stored !== null && stored !== undefined ? stored : initial,
  );
  const write = debounce(() => {
    if (persist) saveData(key, state());
  }, wait);
  subscribeState(write);
  const set = (next) =>
    setState(typeof next === "function" ? next(state()) : next);
  return [state, set, subscribeState];
};
