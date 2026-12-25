// core/runApp.js
import { initRouter } from "../navigations/Router.js"; // ← IMPORTANT: add this line
import {
  applySystemTheme,
  watchSystemTheme,
  colors,
  subscribeTheme,
  dismissSplash,
} from "../utils/themes.js";
import { Container } from "../widgets/Container.js";
import { setGlobalRender } from "../tools/useState.js";
import { beginRenderPass, endRenderPass } from "../widget-factory/reactiveValue.js";
import { renderFailure } from "../utils/errorBoundary.js";
import { ensureErrorReporter } from "../services/errorReporter.js";
import { registerPortal, takePortals } from "./portals.js";
import { reconcileTree } from "./reconcile.js";
import { captureScroll } from "../helpers/captureScroll.js";
import { detachKeptScreens, clearKeptScreens, pruneKeptScreens, beginKeptRebuild, endKeptRebuild, keptScreens } from "./keepAlive.js";

/**
 * Callbacks that run after the app tree is painted.
 *
 * A full render replaces the whole tree synchronously, so code that measures an
 * element, focuses a field or reads a scroll offset had no hook to wait for and
 * settled for `requestAnimationFrame(() => setTimeout(...))` barriers. This is
 * that hook, named.
 * @type {Set<Function>}
 */
const afterRenderListeners = new Set();

/**
 * Subscribes to the end of every app render (initial and rebuilds).
 *
 * The callbacks run synchronously after the new tree is in the DOM and its
 * focus/scroll are restored, so layout can be read immediately. They do not run
 * for a surgical widget update, which does not re-render the app.
 *
 * @param {Function} callback - Called with no arguments after each render.
 * @returns {Function} Unsubscribe.
 */
export const onAfterRender = (callback) => {
  if (typeof callback !== "function") return () => {};
  afterRenderListeners.add(callback);
  return () => afterRenderListeners.delete(callback);
};

/**
 * Runs every after-render callback. One that throws is reported and does not
 * stop the rest: a measurement bug must not leave the next subscriber unheard.
 * @returns {void}
 */
const notifyAfterRender = () => {
  afterRenderListeners.forEach((callback) => {
    try {
      callback();
    } catch (error) {
      console.error("⚠️ [onAfterRender] callback threw:", error);
    }
  });
};

/**
 * Mounts a FletBox application into the DOM and manages its full lifecycle.
 *
 * Sets up the root container, applies the system theme, initialises the router
 * (when routes are provided), and subscribes to theme changes so the app
 * re-renders automatically whenever the user switches between light/dark mode.
 *
 * @param {Function|HTMLElement} App - The root component factory function, or a
 *   pre-built HTMLElement to mount directly.
 * @param {string} [rootId="root"] - The id of the DOM element that will host
 *   the application.
 * @param {boolean} [preventRefresh=true] - When true, browser-level page refresh
 *   is suppressed (feature currently disabled but kept for API compatibility).
 * @param {Object|null} [routes=null] - Route map passed to `initRouter`. When
 *   null, no router is initialised.
 * @returns {{ destroy: Function }} A handle with a `destroy()` method that
 *   tears down the app cleanly (unsubscribes theme listeners, removes DOM nodes).
 */
export const runApp = (
  App,
  rootId = "root",
  preventRefresh = true,
  routes = null,
) => {
  const root = document.getElementById(rootId);
  if (!root) return;

  let currentMainContainer = null;
  let unsubscribeTheme = null;
  let destroyed = false;
  let unwatchSystemTheme = null;

  /**
   * Recursively releases the resources of the entire widget tree before
   * rebuilding it.
   *
   * The core `_cleanup` method is NOT recursive and the MutationObserver does
   * not invoke it, so without this sweep each re-render (setState / theme
   * change) would leak listeners, rAF handles, and timers from descendant
   * widgets. It also fires `onUnmount` handlers (Slider/ListView release
   * there) before each widget's own `_cleanup`.
   *
   * @param {HTMLElement|null} rootEl - The root element of the tree to tear down.
   */
  const teardownTree = (rootEl) => {
    if (!rootEl) return;
    const walk = (el) => {
      const kids = el.children ? Array.from(el.children) : [];
      for (const kid of kids) walk(kid);
      if (Array.isArray(el._unmountFns) && el._unmountFns.length) {
        const fns = el._unmountFns;
        el._unmountFns = [];
        for (const fn of fns) {
          try {
            fn(el);
          } catch (_) {}
        }
      }
      if (typeof el._cleanup === "function") {
        try {
          el._cleanup();
        } catch (_) {}
      }
    };
    walk(rootEl);
  };

  /**
   * Disposes of the portals the app left in `document.body` (overlays), which
   * the tree walk above cannot reach. Each one is torn down like a tree of its
   * own and removed, so a rebuild cannot leave an orphaned dialog behind.
   *
   * @returns {void}
   */
  const teardownPortals = () => {
    for (const portal of takePortals()) {
      teardownTree(portal);
      if (portal.parentNode) portal.parentNode.removeChild(portal);
    }
  };

  /**
   * Records which element holds focus inside a tree, so focus and the text caret
   * can be handed back to the rebuilt tree.
   *
   * `renderApp` discards the whole tree on every state change, and removing a
   * focused element drops focus to `<body>`. That made typing impossible in a
   * controlled `<input>`: one keystroke fired `setState`, the rebuild removed the
   * node, and focus was gone before the second character could be entered.
   *
   * The position of the element is recorded as the chain of child indices from
   * `treeRoot` down to it, which is stable as long as the shape of the tree does
   * not change between renders.
   *
   * @param {HTMLElement} treeRoot - Root of the tree about to be discarded.
   * @returns {{ path: number[], tagName: string, start: number|null, end: number|null } | null}
   *   Snapshot to pass to {@link restoreFocus}, or null when focus is elsewhere.
   */
  const captureFocus = (treeRoot) => {
    if (!treeRoot || typeof document === "undefined") return null;
    const active = document.activeElement;
    if (!active || active === document.body) return null;
    if (!treeRoot.contains(active)) return null;

    const path = [];
    let node = active;
    while (node && node !== treeRoot) {
      const parent = node.parentNode;
      if (!parent) return null;
      path.unshift(Array.prototype.indexOf.call(parent.children, node));
      node = parent;
    }
    if (node !== treeRoot) return null;

    // Only <input>/<textarea>/<select> expose a selection; other elements (and
    // inputs like checkbox or number) throw or return null, so guard on type.
    const selectable =
      active instanceof HTMLInputElement &&
      !["checkbox", "radio", "range", "color", "file", "button", "submit", "reset"].includes(
        active.type,
      );
    let start = null;
    let end = null;
    if (selectable || active instanceof HTMLTextAreaElement) {
      try {
        start = active.selectionStart;
        end = active.selectionEnd;
      } catch (_) {
        start = null;
        end = null;
      }
    }

    // The id is the stable half of the identity: a position shifts when a
    // row above the field appears, an id does not.
    return { path, tagName: active.tagName, id: active.id || null, start, end };
  };

  /**
   * Gives focus back to the element matching a {@link captureFocus} snapshot and
   * restores its caret. A no-op when the rebuilt tree no longer has a focusable
   * element at that position, which is the safe outcome after a route change.
   *
   * @param {{ path: number[], tagName: string, start: number|null, end: number|null } | null} snap
   * @param {HTMLElement} treeRoot - Root of the freshly built tree.
   * @returns {void}
   */
  const restoreFocus = (snap, treeRoot) => {
    if (!snap || !treeRoot) return;
    // Prefer the id: the rebuilt tree can have the same field one row lower or
    // higher (a section that appeared while typing), and the positional path
    // would then focus its neighbour.
    let node = null;
    if (snap.id && typeof treeRoot.querySelector === "function") {
      try {
        const found = treeRoot.querySelector(`#${CSS.escape(snap.id)}`);
        if (found && found.tagName === snap.tagName) node = found;
      } catch (_) {
        node = null;
      }
    }
    if (!node) {
      node = treeRoot;
      for (const index of snap.path) {
        node = node && node.children ? node.children[index] : null;
        if (!node) return;
      }
    }
    if (!node || node.tagName !== snap.tagName) return;
    if (typeof node.focus !== "function") return;

    node.focus({ preventScroll: true });
    if (snap.start !== null && typeof node.setSelectionRange === "function") {
      try {
        node.setSelectionRange(snap.start, snap.end ?? snap.start);
      } catch (_) {
        /* element does not support a selection after all */
      }
    }
  };


  /**
   * Puts every recorded scroll container back where it was in the rebuilt
   * tree (matched by id). A no-op when the rebuilt tree no longer has the
   * container, which is the safe outcome after a route change.
   *
   * @param {{ tops: Map<string, number>, windowTop: number } | null} snap
   * @param {HTMLElement} treeRoot - Root of the freshly built tree.
   * @returns {void}
   */
  const restoreScroll = (snap, treeRoot) => {
    if (!snap) return;
    if (snap.tops?.size && treeRoot && typeof treeRoot.querySelector === "function") {
      for (const [id, top] of snap.tops) {
        let el = null;
        try {
          el = treeRoot.querySelector(`#${CSS.escape(id)}`);
        } catch (_) {
          el = null;
        }
        if (el && typeof el.scrollTop === "number") el.scrollTop = top;
      }
    }
    if (snap.windowTop) {
      try {
        const scroller = document.scrollingElement;
        if (scroller && scroller.scrollTop !== snap.windowTop) scroller.scrollTop = snap.windowTop;
      } catch (_) {
        /* window scroll is best-effort across a rebuild */
      }
    }
  };

  /**
   * Builds the application tree and appends it to the root DOM node.
   *
   * Tears down the previous container (if any) before creating the new one so
   * that every re-render starts from a clean state.
   */
  /**
   * Builds the app tree and puts it on the root.
   *
   * @param {{ forceRebuild?: boolean }} [options] - `forceRebuild` skips the
   *   reconcile fast path (used by theme changes: widgets bake token colors
   *   into their own internals, so adopting the old DOM keeps stale colors).
   * @returns {void}
   */
  const renderApp = (options = {}) => {
    const forceRebuild = Boolean(options && options.forceRebuild);
    // A state write queued before destroy must not paint a tree the app already
    // tore down: the global render callback is cleared too, but the debounce
    // can still fire once after it.
    if (destroyed) {
      endKeptRebuild();
      return;
    }
    // A ready-made element cannot be rebuilt: it is the same tree on every
    // call, and tearing it down runs its slots' cleanup (which empties them)
    // before re-appending the very same, now empty, elements. A global
    // re-render would then erase the app. Function apps are rebuilt normally.
    if (currentMainContainer && typeof App !== "function") {
      endKeptRebuild();
      return;
    }
    const focusSnapshot = currentMainContainer
      ? captureFocus(currentMainContainer)
      : null;
    const scrollSnapshot = currentMainContainer
      ? captureScroll(currentMainContainer)
      : null;

    // The tree is built BEFORE the old one is torn down, so a render that only
    // changed values can adopt it (see ./reconcile.js). The portals leave the
    // registry first: the old tree's overlays must survive a reuse, and the
    // ones this build creates must not be mistaken for them.
    const previousPortals = takePortals();

    // Wrap the component call in a render pass. A reactive value the component
    // reads *here* — a template literal, a conditional, a list — is a structural
    // read, so its key is flagged for an app render. Reads the factory performs
    // while filling props are not flagged, which is what keeps a directly-passed
    // state value surgical.
    beginRenderPass();
    let appContent;
    let failure;
    let failed = false;
    try {
      appContent = typeof App === "function" ? App() : App;
    } catch (error) {
      failed = true;
      failure = error;
    } finally {
      endRenderPass();
    }

    // A throw in the component body — before any widget exists — has no widget
    // to catch it. Without this the root stayed empty and the screen was
    // blank; now it says what went wrong and where. A thrown null (or 0, or "")
    // still counts as a failure: the flag, not the value, decides.
    dismissSplash();
    if (failed) {
      // What the failed build left registered goes; the old tree and its
      // portals go too, exactly as a failed rebuild did before.
      teardownPortals();
      if (currentMainContainer) {
        beginKeptRebuild();
        detachKeptScreens();
        teardownTree(currentMainContainer);
        if (currentMainContainer.parentNode) currentMainContainer.remove();
        currentMainContainer = null;
      }
      for (const portal of previousPortals) {
        teardownTree(portal);
        if (portal.parentNode) portal.parentNode.removeChild(portal);
      }
      renderFailure(root, failure, { widgetName: "App", phase: "app" });
      return;
    }

    const mainContainer = Container({
      margin: 0,
      padding: 0,
      width: "100vw", // ← 100% of the viewport
      minHeight: (typeof CSS !== "undefined" && CSS.supports && CSS.supports("height", "100dvh")) ? "100dvh" : "100vh", // ← 100% of the viewport
      display: "flex",
      flexDirection: "column",
      backgroundColor: colors.background,
      color: colors.text,
      // Roboto is the typeface the framework ships (src/fonts/roboto.css):
      // set here so a project that never touches its index.html still gets it.
      fontFamily: "'Roboto', system-ui, sans-serif",
      transition: "background-color 0.3s ease, color 0.3s ease",
      child: appContent,
    });

    // Same shape: adopt the new values into the tree on screen instead of
    // throwing it away (focus, scroll and widget state survive).
    if (
      !forceRebuild &&
      currentMainContainer &&
      keptScreens().length === 0 &&
      reconcileTree(currentMainContainer, mainContainer)
    ) {
      // The built tree was never inserted: release it and the portals it
      // opened, then hand the old ones back to the registry.
      teardownTree(mainContainer);
      teardownPortals();
      previousPortals.forEach((portal) => registerPortal(portal));
      restoreFocus(focusSnapshot, currentMainContainer);
      restoreScroll(scrollSnapshot, currentMainContainer);
      notifyAfterRender();
      endKeptRebuild();
      return;
    }

    // Fallback: the old tree goes and the new one mounts.
    if (currentMainContainer) {
      beginKeptRebuild();
      detachKeptScreens();
      teardownTree(currentMainContainer);
      if (currentMainContainer.parentNode) currentMainContainer.remove();
      currentMainContainer = null;
    }
    for (const portal of previousPortals) {
      teardownTree(portal);
      if (portal.parentNode) portal.parentNode.removeChild(portal);
    }

    root.appendChild(mainContainer);
    if (mainContainer.triggerMount) mainContainer.triggerMount();
    dismissSplash();
    currentMainContainer = mainContainer;

    restoreScroll(scrollSnapshot, mainContainer);
    restoreFocus(focusSnapshot, mainContainer);
    notifyAfterRender();
    // The new shell has re-appended what it kept: a screen leaving the DOM
    // from now on belongs to a shell that is going away.
    endKeptRebuild();
  };

  // Register renderApp as the global re-render callback so that setState calls
  // anywhere in the tree can trigger a full rebuild.
  setGlobalRender(() => {
    renderApp();
  });

  applySystemTheme();
  unwatchSystemTheme = watchSystemTheme();

  root.style.margin = "0";
  root.style.padding = "0";
  root.style.width = "100vw"; // ← 100% of the viewport
  root.style.minHeight = (typeof CSS !== "undefined" && CSS.supports && CSS.supports("height", "100dvh")) ? "100dvh" : "100vh"; // ← 100% of the viewport
  root.style.display = "flex";
  root.style.flexDirection = "column";
  root.style.backgroundColor = colors.background;
  root.style.color = colors.text;
  root.style.transition = "background-color 0.3s ease, color 0.3s ease";

  // Release any previous tree (e.g. from a prior runApp call or HMR) before
  // clearing. The kept screens are leaving the DOM as part of a replacement,
  // so the window is open here too (renderApp closes it).
  beginKeptRebuild();
  // What a gone shell left behind is not reusable; what is still in the tree is.
  pruneKeptScreens();
  // Out of the tree before its cleanup runs, back into the next one.
  detachKeptScreens();
  Array.from(root.children).forEach((child) => teardownTree(child));
  root.replaceChildren();

  // 🔥 INITIALIZE ROUTER if routes are provided
  if (routes) {
    initRouter(routes);
  }

  renderApp();

  // The theme subscription lives in runApp's scope (NOT attached to a
  // transient container), because renderApp() rebuilds the container on every
  // change. If it were attached to the first container it would auto-cancel
  // after a single use.
  unsubscribeTheme = subscribeTheme(() => {
    root.style.backgroundColor = colors.background;
    root.style.color = colors.text;
    // Theme changes repaint every widget, including the ones that captured a
    // token color in their own closure (Input, Spinner, charts): the
    // reconcile fast path would keep the old palette in those internals.
    renderApp({ forceRebuild: true });
  });

  // Teardown handle — lets callers unmount the app cleanly.
  return {
    /**
     * Unmounts the application: cancels theme subscriptions, stops the system
     * theme watcher, and removes the container from the DOM.
     */
    destroy: () => {
      destroyed = true;
      // The kept screens outlive the tree, not the app.
      clearKeptScreens();
      setGlobalRender(null);
      if (unsubscribeTheme) {
        unsubscribeTheme();
        unsubscribeTheme = null;
      }
      if (unwatchSystemTheme) {
        unwatchSystemTheme();
        unwatchSystemTheme = null;
      }
      if (currentMainContainer) {
        teardownTree(currentMainContainer);
        if (currentMainContainer.parentNode) currentMainContainer.remove();
        currentMainContainer = null;
      }
      teardownPortals();
    },
  };
};

/**
 * Appends a widget to the end of a root DOM element and triggers its mount
 * lifecycle.
 *
 * @param {HTMLElement} widget - The widget element to insert.
 * @param {string} [rootId="root"] - The id of the container element.
 * @returns {HTMLElement} The same widget that was passed in.
 */
export const insertBy = (widget, rootId = "root") => {
  const root = document.getElementById(rootId);
  if (root && widget instanceof HTMLElement) {
    root.appendChild(widget);
    if (widget.triggerMount) widget.triggerMount();
  }
  return widget;
};

/**
 * Prepends a widget to the beginning of a root DOM element and triggers its
 * mount lifecycle.
 *
 * @param {HTMLElement} widget - The widget element to prepend.
 * @param {string} [rootId="root"] - The id of the container element.
 * @returns {HTMLElement} The same widget that was passed in.
 */
export const prependBy = (widget, rootId = "root") => {
  const root = document.getElementById(rootId);
  if (root && widget instanceof HTMLElement) {
    root.insertBefore(widget, root.firstChild);
    if (widget.triggerMount) widget.triggerMount();
  }
  return widget;
};

/**
 * Inserts a widget immediately before a target element and triggers its mount
 * lifecycle.
 *
 * @param {HTMLElement} widget - The widget element to insert.
 * @param {string} targetId - The id of the reference element.
 * @returns {HTMLElement} The same widget that was passed in.
 */
export const insertBefore = (widget, targetId) => {
  const target = document.getElementById(targetId);
  if (target && target.parentNode && widget instanceof HTMLElement) {
    target.parentNode.insertBefore(widget, target);
    if (widget.triggerMount) widget.triggerMount();
  }
  return widget;
};

/**
 * Inserts a widget immediately after a target element and triggers its mount
 * lifecycle.
 *
 * @param {HTMLElement} widget - The widget element to insert.
 * @param {string} targetId - The id of the reference element.
 * @returns {HTMLElement} The same widget that was passed in.
 */
export const insertAfter = (widget, targetId) => {
  const target = document.getElementById(targetId);
  if (target && target.parentNode && widget instanceof HTMLElement) {
    target.parentNode.insertBefore(widget, target.nextSibling);
    if (widget.triggerMount) widget.triggerMount();
  }
  return widget;
};

/**
 * Replaces a target element with a widget and triggers its mount lifecycle.
 *
 * @param {HTMLElement} widget - The widget element to insert in place of the target.
 * @param {string} targetId - The id of the element to be replaced.
 * @returns {HTMLElement} The same widget that was passed in.
 */
export const replaceBy = (widget, targetId) => {
  const target = document.getElementById(targetId);
  if (target && target.parentNode && widget instanceof HTMLElement) {
    target.parentNode.replaceChild(widget, target);
    if (widget.triggerMount) widget.triggerMount();
  }
  return widget;
};

/**
 * Clones a widget into multiple root elements and triggers the mount lifecycle
 * on each clone.
 *
 * @param {HTMLElement} widget - The widget to clone and mount.
 * @param {string[]} rootIds - An array of element ids to mount the widget into.
 * @returns {HTMLElement} The original (un-cloned) widget.
 */
export const mountAll = (widget, rootIds) => {
  rootIds.forEach((id) => {
    const root = document.getElementById(id);
    if (root && widget instanceof HTMLElement) {
      const clone = widget.cloneNode(true);
      root.appendChild(clone);
      if (clone.triggerMount) clone.triggerMount();
    }
  });
  return widget;
};

/**
 * Creates a router-based application instance without immediately rendering a
 * component tree.
 *
 * Useful when the entry point is entirely route-driven and there is no single
 * top-level component to pass to `runApp`.
 *
 * @param {Object} routes - Route map passed to `initRouter`.
 * @param {Object} [options={}] - Configuration options.
 * @param {string} [options.rootId="root"] - The id of the host DOM element.
 * @param {Function|HTMLElement|null} [options.fallback=null] - An optional
 *   element (or factory) to render while the router resolves the first route.
 * @returns {{ start: Function, destroy: Function }} An object with `start()` to
 *   bootstrap the app and `destroy()` to tear it down.
 */
export const createApp = (routes, options = {}) => {
  const {
    rootId = "root",
    fallback = null,
    // The boot kit: the report's home and the app's own name, once, here.
    errorRepo,
    frameworkRepo,
    appName,
    appVersion,
  } = options;
  let unwatchSystemTheme = null;

  const root = document.getElementById(rootId);
  if (root) {
    root.style.margin = "0";
    root.style.padding = "0";
    root.style.width = "100%";
    root.style.minHeight = "100vh";
    root.style.display = "flex";
    root.style.flexDirection = "column";
  }

  return {
    /**
     * Bootstraps the application: applies the system theme, starts the theme
     * watcher, initialises the router, and renders the fallback element (if any).
     */
    start: () => {
      // Only the fields the app gave: passing `undefined` would erase a repo
      // configured earlier.
      const reporter = {};
      if (errorRepo) reporter.githubRepo = errorRepo;
      if (frameworkRepo) reporter.frameworkRepo = frameworkRepo;
      if (appName) reporter.appName = appName;
      if (appVersion) reporter.appVersion = appVersion;
      if (Object.keys(reporter).length) ensureErrorReporter(reporter);
      // Restarting must not stack a second media-query listener on the first:
      // the previous watcher owns a listener nobody else can reach.
      if (unwatchSystemTheme) unwatchSystemTheme();
      applySystemTheme();
      unwatchSystemTheme = watchSystemTheme();
      initRouter(routes);
      const root = document.getElementById(rootId);
      if (root && fallback) {
        root.replaceChildren();
        const fallbackEl =
          typeof fallback === "function" ? fallback() : fallback;
        if (fallbackEl instanceof HTMLElement) root.appendChild(fallbackEl);
      }
      dismissSplash();
    },
    /**
     * Clears the root element, effectively unmounting the application.
     */
    destroy: () => {
      if (unwatchSystemTheme) {
        unwatchSystemTheme();
        unwatchSystemTheme = null;
      }
      const root = document.getElementById(rootId);
      if (root) root.replaceChildren();
    },
  };
};

export default runApp;
