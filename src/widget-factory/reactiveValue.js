/**
 * @file reactiveValue.js
 * @description
 * The reactive-prop protocol shared by `useState`, the widget factory and the
 * prop pipeline.
 *
 * A prop value may be a *reactive value*: an object or function flagged with
 * `_isReactive` that reports the current value of a state key. The factory
 * resolves it whenever the prop is applied, and — when the value carries a
 * `_stateKey` — it also **subscribes** the widget to that key so a later change
 * updates only this widget instead of re-rendering the whole app.
 *
 * Two shapes are supported:
 *
 *  - **Live** (what `useState` returns): a callable that reads the store on every
 *    call. `valueOf`/`toString` also read live, so `${count}`, `count + 1` and
 *    CSS assignment all get the current value.
 *  - **Snapshot** (legacy): an object with a frozen `_value`. Still resolved, but
 *    it cannot auto-subscribe because it has no live source.
 *
 * @module widget-factory/reactiveValue
 */

/**
 * True while `resolveReactive` is reading a value on behalf of the factory.
 *
 * The distinction matters: a read the FACTORY performs (to fill a prop) is a
 * direct binding, but a read the COMPONENT performs (`${count}`, `count > 3`,
 * `count.valueOf()`) means the value also drives structure or computation, so the
 * app has to re-run as well. Reconciling the two is what keeps
 * `Text({ text: count })` surgical without breaking a sibling conditional.
 */
let resolving = false;

/**
 * Depth of the component-render pass, so reads in an event handler or a timer
 * (which run outside the pass) do not mark a key as structurally read.
 */
let renderPassDepth = 0;

/**
 * Keys the component read structurally during the pass that just finished.
 *
 * Rebuilt by every render pass: a component re-reads everything it consumes, so
 * what the last pass saw is the complete picture. Keeping the keys of *earlier*
 * passes instead would pin the app to full re-renders forever after one
 * conditional read, which is exactly what the surgical binding exists to avoid.
 */
let structuralKeys = new Set();

/** The keys collected by the pass currently running, or `null` between passes. */
let passKeys = null;

/**
 * The active derived-value dependency collector, or `null`.
 *
 * While a derived value evaluates, every state reactive or live value it reads
 * reports itself here so the derived can subscribe to exactly what it consumed.
 * A read inside this collector is not a structural component read: the derived
 * owns it.
 */
let activeTracker = null;

/**
 * Runs `fn` with a fresh dependency tracker and returns its result. Nested
 * evaluations stack: an outer derived that reads another derived subscribes to
 * that derived as one live dependency, not to its internal state keys.
 *
 * @param {(dep: { key?: string, live?: Function }) => void} tracker
 * @param {() => *} fn
 * @returns {*}
 */
export const withDependencyTracking = (tracker, fn) => {
  const previous = activeTracker;
  activeTracker = typeof tracker === "function" ? tracker : null;
  try {
    return fn();
  } finally {
    activeTracker = previous;
  }
};

/**
 * The app's structural render callback, installed by `setGlobalRender`.
 * A live value outside the state store (i18n, derived values) needs the same
 * structural path: read inside a computation, it asks the app to re-render.
 */
let structuralRefresh = null;

/**
 * Installs or clears the app render used when a structural live value changes.
 *
 * @param {Function|null} fn
 * @returns {void}
 */
export const setStructuralRefresh = (fn) => {
  structuralRefresh = typeof fn === "function" ? fn : null;
};

/**
 * Requests an app render when `key` was read structurally in the last pass.
 *
 * @param {string} key
 * @returns {void}
 */
export const requestStructuralRefresh = (key) => {
  if (!key || !structuralRefresh) return;
  if (structuralKeys.has(key)) structuralRefresh();
};

/** Marks the start of a component-render pass. */
export const beginRenderPass = () => {
  if (renderPassDepth === 0) passKeys = new Set();
  renderPassDepth++;
};

/** Marks the end of a component-render pass and publishes what it observed. */
export const endRenderPass = () => {
  if (renderPassDepth === 0) return;
  renderPassDepth--;
  if (renderPassDepth === 0) {
    if (passKeys) structuralKeys = passKeys;
    passKeys = null;
  }
};

/**
 * Runs `fn` as a component build and folds the reads it performs into the
 * structural-key set. A route screen built by Scaffold on navigation runs
 * outside the app render pass, so without this its own conditional reads
 * (`currency` choosing a different list of rows) never registered and the
 * screen could not re-render when that state changed.
 *
 * Inside an app render pass this is a plain call: the reads already belong to
 * the pass that is rebuilding the whole tree.
 *
 * @template T
 * @param {() => T} fn
 * @returns {T}
 */
export const runComponentBuild = (fn) => {
  if (passKeys) return fn();
  passKeys = new Set();
  renderPassDepth++;
  try {
    return fn();
  } finally {
    renderPassDepth--;
    for (const key of passKeys) structuralKeys.add(key);
    passKeys = null;
  }
};

/**
 * True when the last render pass consumed `key` structurally, so a change to it
 * needs an app render on top of the surgical prop patch.
 *
 * @param {string} key
 * @returns {boolean}
 */
export const isStructuralRead = (key) => structuralKeys.has(key);

/**
 * True when `val` is a reactive value (live or snapshot).
 *
 * @param {*} val
 * @returns {boolean}
 */
export const isReactive = (val) => Boolean(val) && val._isReactive === true;

/**
 * The state key a reactive value is bound to, or `null` when it is not bound.
 *
 * @param {*} val
 * @returns {string|null}
 */
export const reactiveKeyOf = (val) => (isReactive(val) ? val._stateKey ?? null : null);

/**
 * Resolves a reactive value to its current value. Plain values pass through.
 *
 * A live value is invoked, which is what makes it stay current: every time the
 * prop is re-applied the store is read again. The read is flagged as a factory
 * read so it is not mistaken for a structural one.
 *
 * @param {*} val
 * @returns {*}
 */
export const resolveReactive = (val) => {
  if (typeof val === "function" && val._isReactive) {
    // Save and restore instead of clearing: a reactive whose `valueOf` reads
    // another one would otherwise leave the inner read flagged as the factory's
    // and the outer one reported as a structural read.
    const wasResolving = resolving;
    resolving = true;
    try {
      return val();
    } finally {
      resolving = wasResolving;
    }
  }
  if (val && typeof val === "object" && val._isReactive === true) {
    return val._value !== undefined ? val._value : val.valueOf();
  }
  return val;
};

/**
 * Builds the live reactive value returned by `useState`.
 *
 * It is a **function** (so `resolveReactive` calls it and always gets the
 * current value) decorated with `valueOf`/`toString` (so template literals and
 * arithmetic work) and a `_value` getter (so the legacy `state._value` read
 * keeps working — now live instead of frozen).
 *
 * Every read that the component itself performs during a render pass is recorded
 * in the pass's structural-key set, because such a read means the value is
 * consumed structurally and the app must re-render too.
 *
 * @param {() => *} read - Reads the current value from the store.
 * @param {string} key - The state key this value is bound to.
 * @returns {Function} The live reactive value.
 */
export const createReactiveValue = (read, key) => {
  const live = () => {
    const value = read();
    if (activeTracker) activeTracker({ key });
    else if (!resolving && passKeys) passKeys.add(key);
    return value;
  };
  live._isReactive = true;
  live._stateKey = key;
  live.valueOf = () => live();
  live.toString = () => String(live());
  Object.defineProperty(live, "_value", {
    get: () => live(),
    configurable: true,
  });
  // Public spelling of `_value`. Apps should be able to read a hook without
  // knowing the framework's private naming convention or calling `valueOf()`
  // (which on the useState *tuple* would return the tuple itself).
  Object.defineProperty(live, "value", {
    get: () => live(),
    configurable: true,
  });
  return live;
};

/**
 * Builds a live reactive value backed by an arbitrary subscription rather than
 * a RamStore key. The widget factory binds it through `_subscribe` and patches
 * only the props that carry it; a read performed by a component with the value
 * coerced to text (`\${i18n.live("hi")}`) is marked structural so the app
 * re-renders on change instead.
 *
 * @param {() => *} read - Reads the current value.
 * @param {(listener: Function) => () => void} subscribe - Registers a change listener and returns its unsubscribe.
 * @param {string} [key] - Structural-read key (distinct per live source).
 * @returns {Function} The live reactive value.
 */
export const createLiveValue = (read, subscribe, key) => {
  const live = () => {
    const value = read();
    if (activeTracker) activeTracker({ live, key });
    else if (!resolving && passKeys && key) passKeys.add(key);
    return value;
  };
  live._isReactive = true;
  live._liveKey = key;
  live._subscribe = (listener) => {
    if (typeof listener !== "function" || typeof subscribe !== "function") {
      return () => {};
    }
    return subscribe(listener);
  };
  live.valueOf = () => live();
  live.toString = () => String(live());
  Object.defineProperty(live, "_value", {
    get: () => live(),
    configurable: true,
  });
  Object.defineProperty(live, "value", {
    get: () => live(),
    configurable: true,
  });
  return live;
};

export default {
  isReactive,
  reactiveKeyOf,
  resolveReactive,
  createReactiveValue,
  createLiveValue,
  isStructuralRead,
  beginRenderPass,
  endRenderPass,
  setStructuralRefresh,
  requestStructuralRefresh,
  withDependencyTracking,
};
