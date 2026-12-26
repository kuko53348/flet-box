/**
 * @file computed.js
 * @description Keyed derived state with automatic dependency tracking.
 *
 * A computed value reads state reactives (`useState`) or other live values
 * inside its compute function; those reads are collected and subscribed to.
 * When a dependency changes the derived recomputes once, and only when the
 * result differs (Object.is) does it notify the widgets bound to it.
 * Binding the derived to a widget is surgical: no app render happens.
 */
import {
  createLiveValue,
  requestStructuralRefresh,
  withDependencyTracking,
} from "../widget-factory/reactiveValue.js";
import { useWatchState } from "./useState.js";

/** Keyed computed records. One per key for the life of the page. */
const registry = new Map();
/** Structural-read key sequence, kept apart from state and i18n keys. */
let computedSeq = 0;

const stopAll = (record) => {
  for (const stop of record.stateStops.values()) {
    try {
      stop();
    } catch {
      // already detached
    }
  }
  record.stateStops.clear();
  for (const stop of record.liveStops.values()) {
    try {
      stop();
    } catch {
      // already detached
    }
  }
  record.liveStops.clear();
};

const evaluate = (record) => {
  const nextStateKeys = new Set();
  const nextLiveValues = new Set();
  const value = withDependencyTracking((dep) => {
    if (!dep) return;
    if (dep.key && !dep.live) nextStateKeys.add(dep.key);
    if (dep.live) nextLiveValues.add(dep.live);
  }, record.compute);

  // Re-wire state dependencies: drop keys the branch no longer reads, add the
  // new ones. Conditional computes therefore subscribe to the branch they are
  // on, not to every key they have ever read.
  for (const [key, stop] of [...record.stateStops.entries()]) {
    if (nextStateKeys.has(key)) continue;
    try {
      stop();
    } catch {
      // already detached
    }
    record.stateStops.delete(key);
  }
  for (const key of nextStateKeys) {
    if (record.stateStops.has(key)) continue;
    record.stateStops.set(key, useWatchState(key, () => refresh(record)));
  }

  // A derived can depend on another derived (or any live reactive); that one
  // tells us when it changes, so changing its internals only recomputes it.
  for (const [live, stop] of [...record.liveStops.entries()]) {
    if (nextLiveValues.has(live)) continue;
    try {
      stop();
    } catch {
      // already detached
    }
    record.liveStops.delete(live);
  }
  for (const live of nextLiveValues) {
    if (record.liveStops.has(live)) continue;
    if (typeof live._subscribe !== "function") continue;
    record.liveStops.set(live, live._subscribe(() => refresh(record)));
  }
  return value;
};

const refresh = (record) => {
  if (record.evaluating) return;
  record.evaluating = true;
  try {
    const next = evaluate(record);
    if (record.hasValue && Object.is(next, record.value)) return;
    record.value = next;
    record.hasValue = true;
    for (const listener of [...record.listeners]) {
      try {
        listener();
      } catch {
        // The bound widget reports its own update failure.
      }
    }
    // A component that coerced the value inside its render needs the app
    // re-rendered; prop bindings were already patched by their listener.
    requestStructuralRefresh(record.liveKey);
  } finally {
    record.evaluating = false;
  }
};

/**
 * Creates (or returns) a derived value for `key`.
 *
 * The compute function runs once to collect dependencies, then again whenever
 * one of them changes. Equal results (Object.is) notify nobody. The returned
 * live value can be passed straight into a prop; a template read
 * (`\`Count: \${total}\``) re-renders the app when it changes.
 *
 * @param {string} key - Stable key; the first compute registered under it wins.
 * @param {() => *} compute - Reads state/live values and returns the derived value.
 * @returns {*} The live derived value.
 */
export const computed = (key, compute) => {
  if (typeof key !== "string" || !key) {
    throw new TypeError("computed(key, compute): key must be a non-empty string");
  }
  if (typeof compute !== "function") {
    throw new TypeError("computed(key, compute): compute must be a function");
  }
  const existing = registry.get(key);
  if (existing) return existing.live;

  const record = {
    key,
    compute,
    value: undefined,
    hasValue: false,
    evaluating: false,
    listeners: new Set(),
    stateStops: new Map(),
    liveStops: new Map(),
    liveKey: `__fb_computed_${++computedSeq}`,
    live: null,
  };
  record.live = createLiveValue(
    () => record.value,
    (listener) => {
      record.listeners.add(listener);
      return () => record.listeners.delete(listener);
    },
    record.liveKey,
  );
  registry.set(key, record);
  try {
    record.value = evaluate(record);
    record.hasValue = true;
  } catch (error) {
    stopAll(record);
    registry.delete(key);
    throw error;
  }
  return record.live;
};

/**
 * Drops one computed value, or all of them when `key` is omitted, releasing
 * its dependency subscriptions and binding listeners.
 *
 * @param {string} [key]
 * @returns {void}
 */
export const clearComputed = (key) => {
  const keys = key === undefined ? [...registry.keys()] : [key];
  for (const name of keys) {
    const record = registry.get(name);
    if (!record) continue;
    stopAll(record);
    record.listeners.clear();
    registry.delete(name);
  }
};

export default { computed, clearComputed };
