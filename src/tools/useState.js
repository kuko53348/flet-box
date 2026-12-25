// src/tools/useState.js
import { saveRam, getRam, subscribeRam, hasRam } from "../services/RamStore.js";
import {
  createReactiveValue,
  isStructuralRead,
  setStructuralRefresh,
} from "../widget-factory/reactiveValue.js";

// Store callbacks for each state key
const subscribers = new Map();

// 🔥 Store widgets by state key for automatic updates
const widgetsByKey = new Map();

// Global render function (set by runApp)
let globalRender = null;
// A rebuild already queued for this turn: one per batch of changes.
let renderPending = false;

/**
 * Sets the global render function used to trigger re-renders when state changes.
 * Called by `runApp` to register the application's root render callback.
 *
 * @param {Function} renderFn - The root render function to invoke on state change.
 * @returns {void}
 */
export const setGlobalRender = (renderFn) => {
  globalRender = renderFn;
  // Live values outside the state store (i18n, derived) use the same structural
  // rebuild path as a key read inside a component computation.
  setStructuralRefresh(renderFn ? triggerRender : null);
};

/**
 * Schedules a debounced global re-render to prevent multiple renders firing in
 * rapid succession within the same synchronous execution frame.
 *
 * @returns {void}
 */
const triggerRender = () => {
  // A microtask, not setTimeout(0): the rebuild runs as soon as the current
  // code finishes instead of behind every pending timer, and several changes
  // in the same turn still coalesce into one.
  if (renderPending) return;
  renderPending = true;
  queueMicrotask(() => {
    renderPending = false;
    if (globalRender) globalRender();
  });
};

let ramDispatcherReady = false;

/**
 * Installs **one** RamStore subscriber that dispatches to the widgets and
 * callbacks registered for the key that actually changed.
 *
 * RamStore walks a flat subscriber array on every `saveRam`, so registering one
 * subscriber per key made a single state change cost O(number of keys) — with
 * every callback immediately rejecting the key. One dispatcher makes the lookup
 * O(1), and the work proportional to what the key really has bound.
 *
 * @returns {void}
 */
const ensureRamDispatcher = () => {
  if (ramDispatcherReady) return;
  ramDispatcherReady = true;

  subscribeRam((changedKey, newValue, oldValue) => {
    // A save that stores the value the key already had is not a change. Patching
    // every bound widget and re-running a structural render for it is how a
    // redundant `saveRam(key, same)` became an endless rebuild loop.
    if (changedKey !== null && newValue === oldValue) return;
    const callbacks = subscribers.get(changedKey);
    // A key nobody ever passed to `useState` has no listeners: ignore it.
    if (!callbacks) return;

    // 1. Surgical update: patch only the widgets bound to this key. Skipped
    // when the last render read the key structurally: that read schedules a
    // full rebuild which recreates every widget from the new value, so the
    // patches would be thrown away a tick later.
    const willRebuild = isStructuralRead(changedKey) && Boolean(globalRender);
    if (!willRebuild) {
      const bound = widgetsByKey.get(changedKey);
      if (bound) {
        bound.forEach((propNames, widget) => {
          if (!widget || typeof widget.update !== "function") return;
          // One update for every prop this widget binds to the key: three
          // props on one key used to re-apply the whole widget three times.
          const changed = {};
          propNames.forEach((propName) => {
            changed[propName] = newValue;
          });
          // A state patch carries the resolved value, which looks like a plain
          // prop to bindReactiveProps: keep the key's binding alive or the
          // widget stops receiving surgical updates after the first change.
          widget.update(changed, { keepBindings: propNames });
        });
      }
    }

    // 2. Notify the manual subscribers.
    callbacks.forEach((callback) => callback(newValue, oldValue));

    // 3. A structural read is the only reason left to re-render. With no
    // binding and no structural read the change has no visible consumer: the
    // old `handled === 0` clause re-ran the whole app for nothing.
    if (willRebuild) triggerRender();
  });
};

/**
 * Drops one binding from the store: `key → widget → propName`.
 *
 * Idempotent, because the same release runs from two places: the rebinding
 * path (a prop moved to another key) and the widget's own `onUnmount`.
 *
 * @param {string} key - The state key the binding was created for.
 * @param {Object} widget - The widget the prop was bound to.
 * @param {string} propName - The prop that received the key's value.
 * @returns {void}
 */
const releaseBinding = (key, widget, propName) => {
  const perWidget = widgetsByKey.get(key);
  const props = perWidget && perWidget.get(widget);
  if (props) {
    props.delete (propName);
    if (props.size === 0) perWidget.delete (widget);
    if (perWidget.size === 0) widgetsByKey.delete (key);
  }
  const bound = widget._reactiveBindings;
  if (bound && bound.get(propName) === key) bound.delete(propName);
};

/**
 * Releases whatever state key `propName` is currently bound to on `widget`.
 *
 * The public contract is one binding per prop: when a widget is updated so a
 * prop carries a plain value again, the old key must stop patching it.
 * Idempotent and a no-op for an unbound prop.
 *
 * @param {Object} widget
 * @param {string} propName
 * @returns {void}
 */
export const releaseWidgetBinding = (widget, propName) => {
  if (!widget || !widget._reactiveBindings) return;
  const key = widget._reactiveBindings.get(propName);
  if (key !== undefined) releaseBinding(key, widget, propName);
};

/**
 * Registers a widget instance so it receives automatic prop updates whenever
 * the state value associated with `key` changes.
 *
 * @param {string} key - The state key to watch.
 * @param {Object} widget - The widget instance that exposes an `update` method.
 * @param {string} propName - The prop name on the widget to update with the new value.
 * @returns {void}
 */
export const registerWidget = (key, widget, propName) => {
  // One prop has one binding: a prop rebound to another key releases the old
  // one first, or the old key keeps patching the widget and overwrites the
  // value the new key just applied.
  const bound =
    widget._reactiveBindings || (widget._reactiveBindings = new Map());
  const previousKey = bound.get(propName);
  if (previousKey !== undefined && previousKey !== key) {
    releaseBinding(previousKey, widget, propName);
  }

  // Two levels — key -> widget -> prop names — so looking a widget up is O(1).
  // A flat Set with a linear scan made registering N widgets on the same key
  // O(N^2): 1,600 widgets on one key cost ~44 ms.
  let perWidget = widgetsByKey.get(key);
  if (!perWidget) {
    perWidget = new Map();
    widgetsByKey.set(key, perWidget);
  }
  let propNames = perWidget.get(widget);
  if (!propNames) {
    propNames = new Set();
    perWidget.set(widget, propNames);
  }
  // Idempotent: rebuilding the same widget position must not stack duplicates.
  // The dedupe comes FIRST: pushing the current value on every re-registration
  // nested a second update and overwrote the live reactive function stored in
  // `_originalProps` with a plain value, silently unbinding the prop.
  if (propNames.has(propName)) {
    bound.set(propName, key);
    return;
  }
  propNames.add(propName);
  bound.set(propName, key);

  // Push the current value straight away when the widget can already take it.
  // (During construction `update` does not exist yet — the value has just been
  // applied by the factory, so there is nothing to push.)
  const currentValue = getRam(key);
  if (currentValue !== undefined && widget && widget.update) {
    if (widget._updateDepth) {
      // Already inside update(): the outer pass applied this value, and
      // calling update() again would re-enter it. Writing it plainly into
      // `_originalProps` keeps the widget specials that read it raw happy.
      if (widget._originalProps) widget._originalProps[propName] = currentValue;
    } else {
      widget.update({ [propName]: currentValue }, { keepBindings: new Set([propName]) });
    }
  }

  // Release every binding through ONE onUnmount callback, which the framework
  // fires on BOTH teardown paths. Patching `_cleanup` (the previous approach)
  // leaked: the lifecycle observer never calls `_cleanup`, so a widget removed
  // without a full app rebuild stayed registered forever and kept receiving
  // updates. One callback per widget (not one per binding/rebinding) keeps
  // repeated reactive updates from stacking unmount closures.
  if (!widget._reactiveUnmountInstalled) {
    widget._reactiveUnmountInstalled = true;
    widget.onUnmount(() => {
      const bound = widget._reactiveBindings;
      if (!bound) return;
      for (const [propName, keyName] of [...bound.entries()]) {
        releaseBinding(keyName, widget, propName);
      }
    });
  }
};

/**
 * React-style state hook backed by the persistent RamStore.
 *
 * Creates (or reuses) a keyed state value that survives re-renders.
 * Returns a reactive value object, a setter, and a subscribe function.
 *
 * @param {string} key - Unique key used to store and retrieve the state value.
 * @param {*|Function} initialState - Initial value, or a factory function that returns it.
 * @param {Object|null} [widget=null] - Optional widget to auto-update when state changes.
 * @param {string|null} [propName=null] - The prop name on the widget to receive the new value.
 * @returns {[Object, Function, Function]} Tuple of [reactiveValue, setState, subscribe].
 *
 * @example
 * const [count, setCount, onCount] = useState('counter', 0);
 * setCount(count + 1);
 * onCount((newVal) => console.log('Counter changed to', newVal));
 */
export const useState = (key, initialState, widget = null, propName = null) => {
  // Initialize the state in RamStore if it does not exist yet. `hasRam` is the
  // test, not `getRam`: that reader answers `null` both for a missing key and
  // for a key whose value IS null, so a `null` state was re-seeded on every
  // construction — and when the component had read it structurally, the save
  // re-rendered the app, which re-seeded it again, forever.
  if (!hasRam(key)) {
    saveRam(
      key,
      typeof initialState === "function" ? initialState() : initialState,
    );
  }

  // Register the key so the shared dispatcher knows it has listeners. Previously
  // every key installed its OWN RamStore subscriber, and RamStore notifies all of
  // them on every save — so one state change cost O(number of keys), each callback
  // rejecting the key immediately. One dispatcher makes it O(1) + the work for the
  // key that actually changed.
  if (!subscribers.has(key)) subscribers.set(key, new Set());
  ensureRamDispatcher();

  // 🔥 Register the widget for automatic updates if one was provided
  if (widget && propName) {
    registerWidget(key, widget, propName);
  }

  /**
   * Updates the state value. Accepts either a new value directly or an updater
   * function that receives the current value and returns the next value.
   *
   * @param {*|Function} newValueOrUpdater - New value or `(prevValue) => nextValue` updater.
   * @returns {void}
   */
  const setState = (newValueOrUpdater) => {
    // Read the store rather than a value captured when the hook ran: a setter
    // kept across renders would otherwise compare against a stale `oldValue` and
    // skip the dispatch when an external `saveState` had already moved the key to
    // the value being set — leaving the store, the widgets and the callbacks
    // disagreeing about what the state is.
    const oldValue = getRam(key);
    const newValue =
      typeof newValueOrUpdater === "function"
        ? newValueOrUpdater(oldValue)
        : newValueOrUpdater;

    if (oldValue !== newValue) saveRam(key, newValue);
  };

  /**
   * Subscribes a callback to state changes for this key.
   *
   * @param {Function} callback - Called with `(newValue, oldValue)` on every change.
   * @returns {Function} Unsubscribe function.
   */
  const subscribe = (callback) => {
    if (!subscribers.has(key)) {
      subscribers.set(key, new Set());
    }
    subscribers.get(key).add(callback);
    return () => {
      subscribers.get(key)?.delete (callback);
    };
  };

  // 🔥 A LIVE reactive value: reads the store on every access (so it never goes
  // stale) and carries the key, so WidgetFactory can auto-bind any prop it is
  // passed to. That binding is what makes a state change update **only the widget
  // that uses it** instead of rebuilding the app.
  const reactiveValue = createReactiveValue(() => getRam(key), key);

  // Return an array matching React's useState pattern: [value, setter, subscriber]
  const tuple = [reactiveValue, setState, subscribe];
  // `array.valueOf()` returns the array, which made `useState(k).valueOf()`
  // silently hand back the tuple instead of the value (an array state made it
  // look like a value). Expose an explicit, non-enumerable `value` getter so
  // destructuring and spreading stay intact, and make the tuple's own coercion
  // read the live state like its first element already does.
  Object.defineProperty(tuple, "value", {
    get: () => getRam(key),
    configurable: true,
  });
  Object.defineProperty(tuple, "valueOf", {
    value: () => getRam(key),
    configurable: true,
  });
  Object.defineProperty(tuple, "key", {
    value: key,
    configurable: true,
  });
  return tuple;
};

/**
 * Watches a state key and invokes the callback whenever its value changes.
 * Useful for side effects that should not trigger a full re-render.
 *
 * @param {string} key - The state key to watch.
 * @param {Function} callback - Called with `(newValue, oldValue)` on every change.
 * @returns {Function} Unsubscribe function.
 */
export const useWatchState = (key, callback) => {
  // The dispatcher is installed by useState; a watcher registered before any
  // useState call would otherwise sit dead until something unrelated did.
  ensureRamDispatcher();
  if (!subscribers.has(key)) {
    subscribers.set(key, new Set());
  }
  subscribers.get(key).add(callback);
  return () => {
    subscribers.get(key)?.delete (callback);
  };
};

// Re-export RamStore functions under convenience aliases. `getState` reads a
// key without creating a hook; `useState(key).valueOf()` now reads the same
// value, because the tuple coerces to its state instead of to itself.
export {
  saveRam as saveState,
  getRam as getState,
  subscribeRam as subscribeState,
};
