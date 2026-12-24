/**
 * @file lifecycle.js
 * @description
 * Lifecycle management for widgets via a shared MutationObserver.
 *
 * A single global observer watches `document.body` for DOM mutations and
 * triggers mount / unmount callbacks on all registered widgets. Widgets are
 * automatically pruned from the registry when they are permanently removed from
 * the DOM, preventing memory leaks.
 *
 * Exported API:
 * - `addLifecycle(widget)` – attaches lifecycle hooks to a widget.
 * - `reregister(widget)` – re-adds a previously pruned (never-mounted) widget.
 * - `_debugRegistrySize()` – internal diagnostic helper (not part of public API).
 */

import { leave } from "../animations/transitions.js";
import { reportFailure } from "../utils/errorBoundary.js";

/**
 * Runs one mount/unmount callback with the same isolation the lifecycle
 * sweep always had, and sends a throw (or an async rejection) to the error
 * boundary/journal instead of silently dropping it.
 */
const runLifecycle = (fn, widget, phase) => {
  const report = (error) =>
    reportFailure(error, {
      widgetName: widget._widgetName || widget.tagName || null,
      phase,
      event: phase,
    });
  try {
    const result = fn(widget);
    if (result && typeof result.then === "function" && typeof result.catch === "function") {
      result.catch(report);
    }
  } catch (error) {
    report(error);
  }
};

const registeredWidgets = new Set();
let globalObserver = null;

/**
 * Internal diagnostic hook (not part of the public API).
 * Allows tests to assert that the registry is pruned correctly and has no leaks.
 *
 * @returns {number} Current number of widgets in the lifecycle registry.
 */
export const _debugRegistrySize = () => registeredWidgets.size;

/**
 * Disconnects the global MutationObserver when there are no more widgets to
 * observe. Called after every registry deletion to avoid idle overhead.
 *
 * @returns {void}
 */
const stopObserverIfIdle = () => {
  if (registeredWidgets.size === 0 && globalObserver) {
    globalObserver.disconnect();
    globalObserver = null;
  }
};

/**
 * Iterates over all registered widgets and fires mount or unmount callbacks
 * based on each widget's current connection state.
 *
 * Pruning strategy:
 * - A widget that is disconnected after being mounted is unmarked and its
 *   unmount callbacks are fired. A `setTimeout(0)` defers the actual registry
 *   deletion so synchronous reparenting (e.g. drag-and-drop) does not
 *   accidentally unregister a widget that is immediately re-attached.
 * - A widget that was created but never mounted and is still disconnected
 *   (`_orphanScheduled`) is removed from the registry after one tick without
 *   clearing its handlers, allowing a late `appendChild` to re-mount it via
 *   `reregister`. Its disposers run there (fired, not drained) so a widget that
 *   never mounts cannot keep a reactive binding alive forever.
 *
 * @returns {void}
 */
const checkWidget = (widget) => {
    // isConnected answers the same question without walking the tree from
    // the root for every widget: during a repaint this sweep runs over the
    // whole registry, and contains() per widget made it quadratic.
    const isConnected = widget.isConnected;
    if (isConnected && !widget._mounted) {
      widget._mounted = true;
      widget._orphanScheduled = false;
      // One throwing mount callback must not abort the others (the unmount
      // path already isolates them): a broken observer is not a broken widget.
      widget._mountFns.forEach((fn) => runLifecycle(fn, widget, "mount"));
    } else if (!isConnected && widget._mounted) {
      widget._mounted = false;
      // Fired but NOT drained: a quick reparent (drag & drop) re-attaches the
      // widget before the prune timeout, and the disposers must still be there
      // for the next disconnect. Because `_cleanup` drains the same array, a
      // disposer can run from both paths — they must be idempotent.
      widget._unmountFns.forEach((fn) => runLifecycle(fn, widget, "unmount"));

      // Prune: if the widget is still disconnected after this tick, its lifecycle
      // is complete. Remove it from the registry to avoid or(n) sweeps and leaks.
      // The setTimeout lets synchronous reparenting (drag & drop) complete first.
      setTimeout(() => {
        if (!widget.isConnected) {
          registeredWidgets.delete (widget);
          widget._mountFns = [];
          widget._unmountFns = [];
          stopObserverIfIdle();
        }
      }, 0);
    } else if (!isConnected && !widget._mounted && !widget._orphanScheduled) {
      // Orphan prune: widget was created but never mounted and is still
      // disconnected. Remove it from the registry without clearing handlers so
      // that a late appendChild → reregister can still mount it.
      widget._orphanScheduled = true;
      setTimeout(() => {
        widget._orphanScheduled = false;
        if (!widget._mounted && !widget.isConnected) {
          registeredWidgets.delete (widget);
          // A widget that never mounted never gets onUnmount, and the
          // disposers it registered at construction (the reactive bindings
          // among them) would keep it retained forever. Fired but not
          // drained, exactly like the disconnect path above: a late
          // appendChild → reregister still mounts it, and every disposer is
          // idempotent by contract.
          widget._unmountFns.forEach((fn) => runLifecycle(fn, widget, "unmount"));
          stopObserverIfIdle();
        }
      }, 0);
    }
};

const checkAllStates = () => {
  registeredWidgets.forEach(checkWidget);
};

// Targeted sweep for DOM mutations: only widgets inside the added/removed
// subtrees can have changed connection state, so a repaint, a ghost clone
// appended during a drag or a panel swap no longer re-checks every
// registered widget. The full sweep (scheduleCheck) still runs for
// registrations, which is what orphan pruning needs.
const checkMutations = (records) => {
  const candidates = new Set();
  const collect = (node) => {
    if (!node || node.nodeType !== 1) return;
    if (registeredWidgets.has(node)) candidates.add(node);
    if (node.querySelectorAll) {
      node.querySelectorAll("*").forEach((el) => {
        if (registeredWidgets.has(el)) candidates.add(el);
      });
    }
  };
  for (const record of records) {
    record.addedNodes.forEach(collect);
    record.removedNodes.forEach(collect);
  }
  candidates.forEach(checkWidget);
};

// Coalesced sweep scheduling: registering a shell's worth of widgets used
// to queue one full checkAllStates per widget (O(n^2) contains() calls
// spread over as many microtasks). One scheduled sweep per tick is enough:
// every registration before it runs is seen by the same pass.
let checkScheduled = false;
const scheduleCheck = () => {
  if (checkScheduled) return;
  checkScheduled = true;
  queueMicrotask(() => {
    checkScheduled = false;
    checkAllStates();
  });
};

/**
 * Starts the global MutationObserver if it is not already running.
 * Observes `document.body` for child-list mutations at any depth.
 *
 * @returns {void}
 */
const ensureObserver = () => {
  if (!globalObserver && typeof MutationObserver !== "undefined" && document.body) {
    globalObserver = new MutationObserver(checkMutations);
    globalObserver.observe(document.body, { childList: true, subtree: true });
  }
};

/**
 * Attaches lifecycle hooks to a widget and registers it with the global
 * MutationObserver.
 *
 * After this call the widget exposes:
 * - `onMount(fn)` – registers a callback fired when the widget is inserted into
 *   the live DOM.
 * - `onUnmount(fn)` – registers a callback fired when the widget is removed from
 *   the live DOM.
 * - `triggerMount()` – synchronously fires mount callbacks if the widget is
 *   already connected (useful when called right after `appendChild`). The
 *   observer will not duplicate the call because `_mounted` is set to `true`.
 * - `_cleanup()` – removes the widget from the registry and disconnects the
 *   observer if the registry becomes empty.
 *
 * @param {HTMLElement} widget - The widget to attach lifecycle hooks to.
 * @returns {HTMLElement} The same widget (for chaining).
 */
export const addLifecycle = (widget) => {
  widget._mountFns = [];
  widget._unmountFns = [];
  widget._mounted = false;

  const registerMount = (fn) =>
    typeof fn === "function" && widget._mountFns.push(fn);
  const registerUnmount = (fn) =>
    typeof fn === "function" && widget._unmountFns.push(fn);

  // Both are called as methods AND assigned as properties (`el.onUnmount =
  // fn`). A plain method made the assignment *replace* it, so the callback was
  // never registered and whatever it was meant to release leaked. The accessor
  // makes the two spellings mean the same thing.
  for (const [name, register] of [
    ["onMount", registerMount],
    ["onUnmount", registerUnmount],
  ]) {
    Object.defineProperty(widget, name, {
      configurable: true,
      get: () => register,
      set: register,
    });
  }

  /**
   * Synchronously fires mount callbacks when the widget is already in the DOM.
   * `runApp` / `insertBy` call this immediately after appending the widget so
   * consumers get the mount event without waiting for the observer's next tick.
   * The observer does not duplicate the call because `_mounted` is already `true`.
   *
   * @returns {HTMLElement} The widget itself (for chaining).
   */
  /**
   * Animates the widget out and unmounts it. Idempotent: the first call starts
   * the exit and every later call returns the same promise.
   *
   * @param {object} [options] - See `leave`.
   * @returns {Promise<HTMLElement>}
   */
  widget.exit = (options) => {
    if (!widget._fbExit) widget._fbExit = leave(widget, options);
    return widget._fbExit;
  };

  widget.triggerMount = () => {
    if (!widget._mounted && widget.isConnected) {
      widget._mounted = true;
      // One throwing mount callback must not abort the rest of the sweep:
      // the observer callback is shared by every widget in the document.
      widget._mountFns.forEach((fn) => runLifecycle(fn, widget, "mount"));
    }
    return widget;
  };

  ensureObserver();
  registeredWidgets.add(widget);
  scheduleCheck();

  /**
   * Removes the widget from the lifecycle registry, stops the observer if the
   * registry becomes empty, and releases the widget's resources.
   *
   * Any pending `onUnmount` callbacks are drained (the array is swapped out
   * *before* running them, so the guard also covers a concurrent global-observer
   * fire) and executed exactly once. This makes `onUnmount` the single hook that
   * runs on every teardown path: DOM disconnect (global observer), tree rebuild
   * (`runApp.teardownTree`) and direct `_cleanup()` calls (Scaffold observer).
   *
   * Disposers registered through `onUnmount` MUST be idempotent — they can be
   * triggered by either path, though never twice in practice thanks to the drain.
   *
   * @returns {void}
   */
  widget._cleanup = () => {
    const unmountFns = widget._unmountFns;
    widget._unmountFns = [];
    registeredWidgets.delete (widget);
    stopObserverIfIdle();
    widget._mountFns = [];
    unmountFns.forEach((fn) => runLifecycle(fn, widget, "unmount"));
  };

  return widget;
};

/**
 * Re-registers a previously pruned (never-mounted) widget into the lifecycle
 * registry. Intended to be called when a widget that was built before being
 * appended to the DOM is finally attached via `appendChild`.
 *
 * No-ops when the widget is already mounted or already in the registry.
 *
 * @param {HTMLElement} widget - The widget to re-register.
 * @returns {void}
 */
export const reregister = (widget) => {
  if (!widget || widget._mounted) return;
  if (registeredWidgets.has(widget)) return;
  widget._orphanScheduled = false;
  ensureObserver();
  registeredWidgets.add(widget);
  scheduleCheck();
};
