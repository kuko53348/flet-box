// navigations/Scaffold.js
import { WidgetFactory } from "../widget-factory/index.js";
import { keptScreen, keepScreen, keptScreens } from "../core/keepAlive.js";
import { applyEffects } from "../widget-factory/effects.js";
import { runComponentBuild } from "../widget-factory/reactiveValue.js";
import { Icon } from "../widgets/Icon.js";
import { Spinner } from "../widgets/Spinner.js";
import { FloatingActionButton } from "../widgets/FloatingActionButton.js";
import { colors, subscribeTheme } from "../utils/themes.js";
import { reportFailure } from "../services/errorJournal.js";
import {
  initRouter,
  getCurrentRoute,
  getCurrentPath,
  subscribe,
  loadLazyRoute,
  peekLazyRoute,
} from "./Router.js";
import { Drawer } from "./Drawer.js";
import { CollapsibleSideBar } from "./CollapsibleSideBar.js";
import { BREAKPOINTS } from "../tools/breakpoints.js";
import { atLeast, onBreakpointChange } from "../tools/breakpoints.js";
import { slideIn } from "../animations/transitions.js";

/**
 * @typedef {Object} ScaffoldProps
 * @property {HTMLElement|Function} [appBar] - Top app bar widget or factory function.
 * @property {HTMLElement|Function|Object} [body] - Main content widget, factory function, or route map object.
 * @property {HTMLElement|Function} [bottomBar] - Bottom navigation bar widget or factory function.
 * @property {HTMLElement|Function} [fab] - Floating action button widget or factory function.
 * @property {Object} [drawer] - Drawer instance (created via the Drawer component).
 * @property {HTMLElement|Function} [leftNavBar] - Persistent left sidebar widget or factory function.
 * @property {number} [leftNavBarWidth=260] - Width of the left sidebar in pixels.
 * @property {HTMLElement|Function} [rightNavBar] - Persistent right sidebar widget or factory function.
 * @property {number} [rightNavBarWidth=260] - Width of the right sidebar in pixels.
 * @property {HTMLElement|Function} [navSideBar] - Legacy alias for leftNavBar (deprecated).
 * @property {number} [navSideBarWidth=260] - Width of the legacy navSideBar, on whichever side navSideBarPosition picks.
 * @property {"left"|"right"} [navSideBarPosition="left"] - Legacy: which side navSideBar renders on.
 * @property {Object} [routes] - Route map object for router mode (path → component).
 * @property {string} [basePath] - Deployment prefix, e.g. "/flet-box-docs". Auto-detected when omitted.
 * @property {string} [backgroundColor] - Background color of the scaffold shell.
 * @property {boolean} [closeDrawerOnNavigate=false] - Whether to close the drawer automatically on route change.
 */

/**
 * Scaffold is the top-level layout shell for a page or screen.
 *
 * It composes an optional AppBar, a scrollable body area, a bottom bar,
 * a floating action button, and optional persistent sidebars. It also
 * integrates with the Router module: when `routes` (or a route-map `body`)
 * is provided it initialises the router and re-renders the body on every
 * navigation event, optionally toggling per-route visibility of the AppBar,
 * bottom bar, FAB, and sidebars.
 *
 * @param {ScaffoldProps} props
 * @returns {HTMLElement} The scaffold container element, augmented with
 *   imperative control methods:
 *   - `openDrawer()` / `closeDrawer()` — programmatically show/hide the drawer.
 *   - `updateLeftNavBar(cfg)` / `updateRightNavBar(cfg)` — replace sidebar content.
 *   - `setLeftNavBarWidth(w)` / `setRightNavBarWidth(w)` — resize a sidebar at runtime.
 */
import { toREM } from "../utils/units.js";
import { watchResize } from "../utils/resizeWatcher.js";
import { setDocumentMeta } from "../utils/documentMeta.js";

/** The body a lazy route paints while its module is still loading. */
const lazyLoadingScreen = () => {
  const box = WidgetFactory({
    tag: "div",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flex: 1,
    minHeight: "40vh",
    padding: 24,
  });
  box.appendChild(Spinner({ size: 28, label: "Loading page" }));
  return box;
};

/** The body a lazy route paints when its loader rejects. */
const lazyErrorScreen = (error) => {
  const message = error && error.message ? error.message : String(error);
  const box = WidgetFactory({
    tag: "div",
    role: "alert",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 24,
    color: colors.text,
  });
  const title = WidgetFactory({ tag: "strong", text: "Could not load this route." });
  const detail = WidgetFactory({ tag: "span", text: message });
  box.appendChild(title);
  box.appendChild(detail);
  return box;
};

const baseScaffold = (props = {}) => {
  const {
    appBar: originalAppBar,
    body,
    bottomBar: originalBottomBar,
    fab: originalFab,
    drawer,
    leftNavBar,
    leftNavBarWidth = 260,
    rightNavBar,
    rightNavBarWidth = 260,
    navSideBar, // legacy support
    navSideBarWidth = 260,
    navSideBarPosition = "left",
    routes,
    // An instance from createRouter(); without it the shell uses the default router.
    router,
    basePath,
    backgroundColor = colors.background,
    closeDrawerOnNavigate = false,
    // Adaptive shells: when the app provides BOTH a sidebar and a bottom bar,
    // only one is shown at a time - the sidebar from `navBreakpoint` up, the
    // bottom bar below it - re-evaluated whenever the viewport crosses a step.
    // An app that wants both at once passes adaptiveNav: false.
    adaptiveNav = true,
    navBreakpoint = "md",
    forceMobile = false,
    forceDesktop = false,
    ...rest
  } = props;

  let routesConfig = null;
  let isRouterMode = false;
  // What the app wants to know on each navigation (hide chrome, reset scroll)
  // without importing the global router subscribe.
  const routeChangeHandlers = new Set();
  let unsubscribe = null;
  let unsubscribeTheme = null;
  let drawerInstance = null;
  let drawerActive = false;

  // Determine whether to operate in router mode.
  // Router mode is active when an explicit routes map, a router instance, or a
  // plain-object body (treated as a route map) is supplied.
  if (router && typeof router === "object") {
    isRouterMode = true;
  } else if (routes && typeof routes === "object" && Object.keys(routes).length > 0) {
    routesConfig = routes;
    isRouterMode = true;
  } else if (
    body &&
    typeof body === "object" &&
    !(body instanceof HTMLElement) &&
    !body.nodeType
  ) {
    routesConfig = body;
    isRouterMode = true;
  }

  // Bootstrap the router with the current browser URL so deep-links work
  // on first load without redirecting to "/". `basePath` pins the deployment
  // prefix when the app is served from a subpath (e.g. GitHub Pages).
  // The one API the shell talks to: the app's instance, or the module router.
  const routerApi =
    router && typeof router === "object"
      ? router
      : { init: initRouter, getCurrentRoute, getCurrentPath, subscribe };

  if (isRouterMode && routesConfig) {
    const currentUrl =
      typeof window !== "undefined" ? window.location.pathname : "/";
    routerApi.init(routesConfig, currentUrl, { base: basePath });
  }

  // Resolve the legacy navSideBar prop to the appropriate side, and carry its
  // own width with it: reading the position but not the width made
  // `navSideBarWidth` a documented no-op that always painted 260.
  let finalLeftNavBar = leftNavBar;
  let finalRightNavBar = rightNavBar;
  let finalLeftWidth = leftNavBarWidth;
  let finalRightWidth = rightNavBarWidth;
  if (navSideBar && !leftNavBar && !rightNavBar) {
    if (navSideBarPosition === "right") {
      finalRightNavBar = navSideBar;
      finalRightWidth = navSideBarWidth;
    } else {
      finalLeftNavBar = navSideBar;
      finalLeftWidth = navSideBarWidth;
    }
  }

  /**
   * Normalises a prop value to an HTMLElement.
   * Accepts an HTMLElement directly, a factory function, or null/undefined.
   *
   * A boolean is the documented "show / hide this slot" value, never a widget,
   * so it resolves to an empty slot instead of reaching appendChild() and
   * throwing on a non-Node.
   *
   * @param {HTMLElement|Function|boolean|null} item
   * @returns {HTMLElement|null}
   */
  const toElement = (item) => {
    if (!item || typeof item === "boolean") return null;
    if (item instanceof HTMLElement) return item;
    if (typeof item === "function") return item();
    return item;
  };

  // Root container: full-viewport flex column that holds all layout zones.
  // Safe-area insets live here when the shell has no bar of its own to carry
  // them (AppBar pads its own top, BottomBar its own bottom): a
  // Scaffold without an appBar — screens with custom headers — otherwise
  // paints its first row under the notch/dynamic island on iPhone and
  // punch-hole Androids, where the system bars overlap the web content.
  const container = WidgetFactory({
    tag: "div",
    display: "flex",
    flexDirection: "column",
    width: "100%",
    height: "100vh",
    // border-box: the safe-area paddings below must come OUT of the 100vh,
    // not add to it — with content-box the root overflows the viewport by
    // the inset height and the bottom bar is clipped off-screen.
    boxSizing: "border-box",
    backgroundColor: backgroundColor,
    position: "relative",
    overflow: "hidden",
    ...(originalAppBar ? {} : { paddingTop: "env(safe-area-inset-top, 0px)" }),
    ...(originalBottomBar ? {} : { paddingBottom: "env(safe-area-inset-bottom, 0px)" }),
    ...rest,
  });
  // Applied directly as well: the prop pipeline's unit conversion is not
  // guaranteed to pass an env() string through untouched on every widget
  // path, and a dropped inset is invisible until a notched device ships.
  // Direct assignment cannot be mangled; a caller-supplied padding via
  // `rest` still wins because it was applied by the factory after these.
  if (!originalAppBar && rest.paddingTop === undefined && container.style) {
    container.style.paddingTop = "env(safe-area-inset-top, 0px)";
  }
  if (!originalBottomBar && rest.paddingBottom === undefined && container.style) {
    container.style.paddingBottom = "env(safe-area-inset-bottom, 0px)";
  }
  // Left/right insets: a landscape notched phone can put content under the
  // corner bars even when top/bottom are handled. The root carries them so
  // the appBar, body and sidebars all stay inside the safe area.
  if (rest.paddingLeft === undefined && container.style) {
    container.style.paddingLeft = "env(safe-area-inset-left, 0px)";
  }
  if (rest.paddingRight === undefined && container.style) {
    container.style.paddingRight = "env(safe-area-inset-right, 0px)";
  }
  // 100dvh follows the browser toolbar/url bar; 100vh is the fallback for
  // engines without it. A caller-supplied height still wins.
  if (rest.height === undefined && container.style) {
    container.style.height = "100vh";
    if (typeof CSS !== "undefined" && CSS.supports && CSS.supports("height", "100dvh")) {
      container.style.height = "100dvh";
    }
  }

  // The shell flags the last paint used, so a breakpoint crossing can repaint
  // only the chrome (app bar, bars, FAB, drawer) without rebuilding the body.
  let lastShellConfig = { static: true };

  /** True when the shell is in its narrow (drawer + bar/FAB) layout. */
  const isSmallScreen = () =>
    forceMobile || (!forceDesktop && !atLeast(navBreakpoint));

  // Slot references — populated during buildStructure().
  let appBarContainer = null;
  let bottomBarContainer = null;
  let fabContainer = null;
  let leftNavBarContainer = null;
  let rightNavBarContainer = null;
  let mainContentContainer = null;

  // Adaptive navigation: one bar at a time when both exist. `bottomBarWanted`
  // and `leftBarWanted` are what the route asked for; the width decides which
  // of the two is actually shown.
  const adaptiveNavActive = Boolean(adaptiveNav && finalLeftNavBar && originalBottomBar);
  let bottomBarWanted = Boolean(originalBottomBar);
  let leftBarWanted = Boolean(finalLeftNavBar);
  const applyNavVisibility = () => {
    const wide = atLeast(navBreakpoint);
    if (bottomBarContainer) {
      bottomBarContainer.style.display =
        bottomBarWanted && !(adaptiveNavActive && wide) ? "block" : "none";
    }
    if (leftNavBarContainer) {
      const showLeft = leftBarWanted && !(adaptiveNavActive && !wide);
      leftNavBarContainer.style.display = showLeft ? "block" : "none";
      if (mainContentContainer) {
        mainContentContainer.style.width = showLeft ? `calc(100% - ${toREM(finalLeftWidth)})` : "";
      }
    }
  };

  /**
   * Removes all direct children from a container, calling their `_cleanup`
   * hook first to release subscriptions and event listeners.
   *
   * @param {HTMLElement|null} target
   */
  const clearContainer = (target, keep = null) => {
    if (!target) return;
    // The kept child is never detached: this slot reinstalls the SAME element
    // instance on theme flips and route revisits, and a detach+reattach would
    // still queue a removal record the Scaffold observer turns into
    // `_cleanup()` on the whole subtree. Cleanup drains mount and unmount
    // handlers for good, leaving a live-looking but dead widget (a ListView
    // that never virtualizes again, a bottom bar that stops following routes,
    // a mini player that never repaints). Genuinely replaced nodes still
    // clean up.
    const kept = keep instanceof Set ? keep : keep ? new Set([keep]) : new Set();
    for (const child of Array.from(target.childNodes)) {
      if (kept.has(child)) continue;
      child._fbSlotObserver?.();
      if (typeof child._cleanup === "function") child._cleanup();
      target.removeChild(child);
    }
  };

  /**
   * Forces a widget to fill the available space inside the body area.
   * Necessary because body children must stretch to the flex container.
   *
   * @param {HTMLElement} widget
   * @returns {HTMLElement}
   */
  const makeFullSize = (widget) => {
    if (widget && widget.style) {
      // Size only, never layout: forcing display:flex/column here turned a
      // GridView body into a single column and a Row body vertical. The
      // body's own display (grid, row, flex column…) is its contract.
      widget.style.flex = "1";
      widget.style.width = "100%";
      widget.style.minWidth = "0";
      widget.style.minHeight = "0";
    }
    return widget;
  };

  // A route may own a drawer visibility override just like the other shell
  // slots. Destroy the previous instance before constructing the next one so
  // hidden routes leave no overlay or document listeners behind.
  // The drawer may be a function that resolves the current one: the mobile
  // drawer of a leftNavBar only exists on narrow screens, while an explicit
  // drawer stays the same instance on both sides of the breakpoint.
  let resolvedDrawerSource = null;
  const updateDrawer = (cfg) => {
    const rawSource = cfg === false ? null : cfg === true || cfg === undefined ? drawer : cfg;
    const source = typeof rawSource === "function" ? rawSource() : rawSource;
    if (!source) {
      drawerActive = false;
      if (drawerInstance && drawerInstance === resolvedDrawerSource) {
        drawerInstance.close?. ();
        return;
      }
      if (drawerInstance && typeof drawerInstance.destroy === "function") {
        drawerInstance.destroy();
      }
      drawerInstance = null;
      resolvedDrawerSource = null;
      delete container._drawer;
      delete container.openDrawer;
      delete container.closeDrawer;
      return;
    }
    if (source === drawerInstance) {
      drawerActive = true;
      resolvedDrawerSource = source;
      return;
    }
    if (drawerInstance && typeof drawerInstance.destroy === "function") {
      drawerInstance.destroy();
    }
    drawerInstance = null;
    resolvedDrawerSource = source;
    delete container._drawer;
    const instance = toElement(source);
    if (!instance) return;
    drawerInstance = instance;
    drawerActive = true;
    container._drawer = instance;
    container.openDrawer = () => drawerInstance?.open?. () ?? drawerInstance?.toggle?. ();
    container.closeDrawer = () => drawerInstance?.close?. () ?? drawerInstance?.toggle?. ();
  };

  /**
   * Replaces the content of the AppBar slot.
   * Pass `false` to hide the AppBar entirely; pass `true`/`undefined` to
   * render the original AppBar; pass an element/function to render a custom one.
   * Also wires the drawer open() to the AppBar's menu icon when a drawer is present.
   *
   * @param {boolean|HTMLElement|Function|undefined} cfg
   */
  const updateAppBar = (cfg) => {
    if (!appBarContainer) return;
    const widget =
      cfg === false
        ? null
        : cfg === true || cfg === undefined
          ? toElement(originalAppBar)
          : toElement(cfg);
    clearContainer(appBarContainer, widget);
    if (cfg === false) {
      appBarContainer.style.display = "none";
      return;
    }
    appBarContainer.style.display = "block";
    if (widget) {
      if (widget.parentNode !== appBarContainer) appBarContainer.appendChild(widget);
      // A menu icon this shell injected on an earlier pass is removed first:
      // crossing back to the wide layout must not leave a hamburger on desktop.
      widget.querySelectorAll("[data-fb-auto-menu]").forEach((node) => node.remove());
      // Auto-wire the first Material Icons "menu" icon to open the drawer,
      // so callers don't need to pass an explicit onPress handler.
      if (drawerActive && drawerInstance) {
        let menuIcon = [...widget.querySelectorAll(".material-icons")].find(
          (icon) => icon.textContent?.trim() === "menu",
        );
        // On a narrow screen with a bottom bar, the sidebar lives in a drawer
        // and the hamburger is the way in. Without a bottom bar the shell
        // paints a FAB with the hamburger instead.
        if (!menuIcon && isSmallScreen() && originalBottomBar) {
          const menu = Icon({
            name: "menu",
            size: 24,
            "aria-label": "Open menu",
          });
          menu.setAttribute("data-fb-auto-menu", "");
          const leading = widget.firstElementChild;
          if (leading && !leading.querySelector(".material-icons") && !leading.firstElementChild) {
            leading.appendChild(menu);
          } else {
            widget.insertBefore(menu, widget.firstChild);
          }
          // Icon() returns the .material-icons span itself (not a wrapper).
          menuIcon = menu.classList.contains("material-icons")
            ? menu
            : menu.querySelector(".material-icons");
        }
        if (menuIcon && menuIcon.textContent?.trim() === "menu") {
          const oldClick = menuIcon.onclick;
          menuIcon.onclick = (e) => {
            e.stopPropagation();
            if (oldClick) oldClick(e);
            if (
              drawerInstance.open &&
              typeof drawerInstance.open === "function"
            ) {
              drawerInstance.open();
            } else if (drawerInstance.toggle) {
              drawerInstance.toggle();
            }
          };
          // An unnamed `Icon` is `aria-hidden` decoration, and a control you can
          // tab to that a reader is told to ignore is worse than either. Then run
          // the engine's own pass over it: role, Tab stop, Enter and Space — and
          // the release of the handler it adds, which a hand-written
          // `addEventListener` would leak.
          menuIcon.removeAttribute("aria-hidden");
          // The app's name wins. This is a fallback for an icon nobody named —
          // not a rename — and the shell cannot know the app's language, so
          // writing over an explicit label turned "Open the menu" into
          // "Open menu" for every reader on a Spanish screen.
          if (!menuIcon.hasAttribute("aria-label")) {
            menuIcon.setAttribute("aria-label", "Open menu");
          }
          applyEffects(menuIcon);
        }
      }
    }
  };

  /**
   * Replaces the content of the bottom bar slot.
   * Pass `false` to hide it; `true`/`undefined` renders the original bottomBar prop.
   *
   * @param {boolean|HTMLElement|Function|undefined} cfg
   */
  const updateBottomBar = (cfg) => {
    if (!bottomBarContainer) return;
    const widget =
      cfg === false
        ? null
        : cfg === true || cfg === undefined
          ? toElement(originalBottomBar)
          : toElement(cfg);
    clearContainer(bottomBarContainer, widget);
    bottomBarWanted = cfg !== false;
    if (widget && widget.parentNode !== bottomBarContainer) bottomBarContainer.appendChild(widget);
    applyNavVisibility();
  };

  /**
   * Replaces the content of the FAB slot.
   * Pass `false` to hide it; `true`/`undefined` renders the original fab prop.
   *
   * @param {boolean|HTMLElement|Function|undefined} cfg
   */
  const openActiveDrawer = () => {
    if (!drawerInstance) return;
    if (typeof drawerInstance.open === "function") drawerInstance.open();
    else if (typeof drawerInstance.toggle === "function") drawerInstance.toggle();
  };

  /** On a narrow screen with a sidebar and no bottom bar, the hamburger is a FAB. */
  const menuFabActive = () =>
    Boolean(finalLeftNavBar) && !originalBottomBar && isSmallScreen();

  const buildMenuFab = () =>
    FloatingActionButton({
      icon: "menu",
      label: "Open menu",
      "aria-label": "Open menu",
      onPress: openActiveDrawer,
    });

  const updateFab = (cfg) => {
    if (!fabContainer) return;
    const widget =
      cfg === false
        ? null
        : cfg === true || cfg === undefined
          ? toElement(originalFab)
          : toElement(cfg);
    const menuFab = menuFabActive() ? buildMenuFab() : null;
    clearContainer(fabContainer, widget);
    if (!widget && !menuFab) {
      fabContainer.style.display = "none";
      return;
    }
    fabContainer.style.display = "flex";
    fabContainer.style.flexDirection = "column";
    fabContainer.style.alignItems = "flex-end";
    fabContainer.style.gap = toREM(12);
    if (widget && widget.parentNode !== fabContainer) fabContainer.appendChild(widget);
    if (menuFab) fabContainer.appendChild(menuFab);
  };

  /**
   * Chooses the AppBar for the current screen width:
   * - wide: the app's own bar (or none);
   * - narrow with a sidebar and a bottom bar: an auto hamburger bar when the
   *   app has no AppBar;
   * - narrow with a sidebar and no bottom bar: no auto bar, because the FAB
   *   carries the hamburger.
   */
  const resolveAppBarCfg = (rawCfg = true) => {
    if (rawCfg === false) return false;
    if (rawCfg === true && originalAppBar === undefined && finalLeftNavBar && isSmallScreen()) {
      return originalBottomBar
        ? Icon({ name: "menu", size: 24, "aria-label": "Open menu" })
        : false;
    }
    return rawCfg;
  };

  /**
   * Replaces the content of the left sidebar slot.
   * When a sidebar is shown, the main content area is narrowed accordingly.
   *
   * @param {boolean|HTMLElement|Function|undefined} cfg
   */
  // A collapsible sidebar changes its own width on toggle; the fixed slot
  // around it used to keep the expanded width, leaving a blank gutter and
  // never giving the space back. Follow the widget's real width instead.
  const syncSlotWidth = (slot, widget, isLeft) => {
    if (!widget || typeof ResizeObserver === "undefined") return;
    widget._fbSlotObserver?.();
    widget._fbSlotObserver = watchResize(widget, () => {
      const w = widget.offsetWidth;
      if (!w) return;
      slot.style.width = toREM(w);
      if (isLeft && mainContentContainer) {
        mainContentContainer.style.width = `calc(100% - ${toREM(w)})`;
      }
    });
  };

  const updateLeftBar = (cfg) => {
    if (!leftNavBarContainer) return;
    const widget =
      cfg === false
        ? null
        : cfg === true || cfg === undefined
          ? toElement(finalLeftNavBar)
          : toElement(cfg);
    clearContainer(leftNavBarContainer, widget);
    // A left nav that resolved to nothing (the mobile drawer mode hands a
    // function returning false) must not keep an empty column taking width.
    leftBarWanted = Boolean(widget);
    if (widget) {
      if (widget.parentNode !== leftNavBarContainer) leftNavBarContainer.appendChild(widget);
      syncSlotWidth(leftNavBarContainer, widget, true);
    }
    applyNavVisibility();
  };

  /**
   * Replaces the content of the right sidebar slot.
   *
   * @param {boolean|HTMLElement|Function|undefined} cfg
   */
  const updateRightBar = (cfg) => {
    if (!rightNavBarContainer) return;
    const widget =
      cfg === false
        ? null
        : cfg === true || cfg === undefined
          ? toElement(finalRightNavBar)
          : toElement(cfg);
    clearContainer(rightNavBarContainer, widget);
    if (cfg === false) {
      rightNavBarContainer.style.display = "none";
      return;
    }
    rightNavBarContainer.style.display = "block";
    if (widget) {
      if (widget.parentNode !== rightNavBarContainer) rightNavBarContainer.appendChild(widget);
      syncSlotWidth(rightNavBarContainer, widget, false);
    }
  };

  // Screen entrance: a new body fades and settles in once. Reinstalling the
  // same instance (theme flip, route revisit) must not replay it.
  let lastAnimatedBody = null;

  // Which route the body currently shows. The body container is the app's
  // scroller, so a route change has to start at the top; a theme flip or a
  // re-render of the same route must not move the reader.
  let renderedPath = null;
  // Where the reader was on each screen: going back is returning, not
  // starting over.
  const scrollMemory = new Map();
  // The new screen's name, for a reader who cannot see the swap.
  let routeStatus = null;
  // True while the mounted body is a lazy route's loading placeholder, so a
  // same-path notify does not mistake it for the real screen.
  let paintedLazyPending = false;
  // Guards asynchronous route loads against a later navigation or repaint.
  let bodyRenderToken = 0;

  const BODY_ENTRANCE = { direction: "up", distance: 12, duration: 240, fade: true };

  /**
   * The entrance options a route asked for: a `slide*`/`fade` shorthand, a
   * `slideIn` options object, or none. Motion is opt-in per route: the default
   * body is swapped in place, because a default fade starts every screen from
   * `opacity: 0` and reads as a reload flicker on each navigation.
   *
   * @param {*} value - `routeConfig.transition`.
   * @returns {Object|null}
   */
  const transitionOptions = (value) => {
    if (value === undefined || value === null || value === false || value === "none") return null;
    if (value && typeof value === "object") return { ...BODY_ENTRANCE, ...value };
    if (typeof value === "string") {
      const match = /^slide(up|down|left|right)?$/i.exec(value);
      if (match) return { ...BODY_ENTRANCE, direction: (match[1] || "up").toLowerCase() };
      if (value === "fade") return { ...BODY_ENTRANCE, distance: 0 };
    }
    return BODY_ENTRANCE;
  };

  const animateBodyEntrance = (bodyWidget, transition) => {
    if (!bodyWidget || bodyWidget === lastAnimatedBody) return;
    lastAnimatedBody = bodyWidget;
    const options = transitionOptions(transition);
    if (options) slideIn(bodyWidget, options);
  };

  /**
   * Re-renders the body area for the current route (router mode) or static body.
   * In router mode, also updates the AppBar, bottom bar, FAB, and sidebars
   * according to per-route visibility configuration.
   */
  const updateBody = ({ repaint = false } = {}) => {
    if (!mainContentContainer) return;
    const renderToken = ++bodyRenderToken;
    // No upfront clear: each branch resolves its incoming body first and
    // clears with that element kept, so reinstalling the same instance
    // (theme flip, route revisit) never destroys its lifecycle.

    if (isRouterMode) {
      const routeConfig = routerApi.getCurrentRoute();
      let route = routeConfig;
      let appBarCfg = true;
      let bottomBarCfg = true;
      let fabCfg = true;
      let drawerCfg = true;
      let leftBarCfg = true;
      let rightBarCfg = true;

      // A route entry can be a plain component or a config object with
      // per-route visibility overrides for shell zones.
      if (
        routeConfig &&
        typeof routeConfig === "object" &&
        !(routeConfig instanceof HTMLElement)
      ) {
        route = routeConfig.body || routeConfig;
        appBarCfg =
          routeConfig.appBar !== undefined ? routeConfig.appBar : true;
        bottomBarCfg =
          routeConfig.bottomBar !== undefined ? routeConfig.bottomBar : true;
        fabCfg = routeConfig.fab !== undefined ? routeConfig.fab : true;
        drawerCfg = routeConfig.drawer !== undefined ? routeConfig.drawer : true;
        leftBarCfg =
          routeConfig.leftNavBar !== undefined ? routeConfig.leftNavBar : true;
        rightBarCfg =
          routeConfig.rightNavBar !== undefined
            ? routeConfig.rightNavBar
            : true;
      }

      // A lazy route resolves its loader only when visited, then treats the
      // resolved screen as the body. While it is pending the shell paints a
      // loading status and leaves the route identity alone.
      const lazyLoader =
        routeConfig && typeof routeConfig === "object" && typeof routeConfig.lazy === "function"
          ? routeConfig.lazy
          : null;
      let lazyPending = false;
      if (lazyLoader) {
        const loaded = peekLazyRoute(routeConfig);
        if (loaded !== undefined) route = loaded;
        else lazyPending = true;
      }

      // A keepAlive route is mounted once and then only shown or hidden: its
      // state (fields, scroll inside it, open panels) is the reason to ask.
      const nextPath = routerApi.getCurrentPath();
      // Per-route document metadata: a route's `meta` updates the title, lang
      // and social/canonical tags; a route without one restores the boot
      // baseline instead of inheriting the previous screen's title.
      if (renderedPath !== nextPath) {
        setDocumentMeta(
          routeConfig &&
            typeof routeConfig === "object" &&
            routeConfig.meta &&
            typeof routeConfig.meta === "object"
            ? routeConfig.meta
            : {},
        );
      }
      // A route that says `reuse` owns its updates: its own bindings patch the
      // widgets they own, so a same-path notify must not throw them away. A
      // repaint (theme) still rebuilds, because the colors are baked at build.
      if (
        routeConfig &&
        typeof routeConfig === "object" &&
        routeConfig.reuse === true &&
        renderedPath === nextPath &&
        !repaint &&
        !paintedLazyPending &&
        !lazyPending &&
        mainContentContainer &&
        mainContentContainer.firstElementChild
      ) {
        return;
      }
      // What identifies the mounted body: an explicit route `key` (the screen
      // is the same whatever the path, like a tab set), or the path itself for
      // a keepAlive route. Everything else is rebuilt.
      const routeIdentity = lazyPending
        ? null
        : routeConfig && typeof routeConfig === "object"
          ? routeConfig.key !== undefined
            ? `key:${routeConfig.key}`
            : routeConfig.keepAlive
              ? `path:${nextPath}`
              : null
          : null;
      let bodyWidget = routeIdentity ? keptScreen(routeIdentity) : null;
      const fresh = !bodyWidget;
      if (!bodyWidget) {
        bodyWidget = runComponentBuild(() =>
          makeFullSize(lazyPending ? lazyLoadingScreen() : toElement(route)),
        );
      }
      if (routeIdentity) keepScreen(routeIdentity, bodyWidget);
      // Everything kept stays; the incoming screen joins them.
      const kept = new Set(keptScreens());
      kept.add(bodyWidget);
      clearContainer(mainContentContainer, kept);
      if (bodyWidget && bodyWidget.parentNode !== mainContentContainer) mainContentContainer.appendChild(bodyWidget);
      for (const el of keptScreens()) el.style.display = el === bodyWidget ? "" : "none";
      // A rebuild of the same route (theme repaint, lazy resolve) is not an
      // entrance: replaying the animation there is another visible flicker.
      const routeChanged = renderedPath === null || renderedPath !== nextPath;
      if (fresh) animateBodyEntrance(bodyWidget, routeChanged ? routeConfig?.transition : false);
      // A new screen starts at its top: the scroller belongs to Scaffold and
      // survives the body swap, so the previous screen's offset would stay.
      if (renderedPath !== null && renderedPath !== nextPath) {
        // Remember where the old screen was, and return to where the new one
        // was left (0 the first time).
        scrollMemory.set(renderedPath, mainContentContainer.scrollTop);
        mainContentContainer.scrollTop = scrollMemory.get(nextPath) ?? 0;
        // A keyboard reader stays on the old screen otherwise: the body was
        // swapped under them. Focus the new content and say its name.
        mainContentContainer.focus({ preventScroll: true });
        if (!routeStatus && container) {
          routeStatus = WidgetFactory({
            tag: "span",
            role: "status",
            "aria-live": "polite",
            position: "absolute",
            width: toREM(1),
            height: toREM(1),
            overflow: "hidden",
            clipPath: "inset(50%)",
            whiteSpace: "nowrap",
          });
          container.appendChild(routeStatus);
        }
        if (routeStatus) {
          routeStatus.textContent = document.title || nextPath;
        }
      }
      renderedPath = nextPath;
      paintedLazyPending = lazyPending;
      lastShellConfig = {
        static: false,
        appBarCfg,
        bottomBarCfg,
        fabCfg,
        drawerCfg,
        leftBarCfg,
        rightBarCfg,
      };
      updateDrawer(drawerCfg);
      updateAppBar(resolveAppBarCfg(appBarCfg));
      updateBottomBar(bottomBarCfg);
      updateFab(fabCfg);
      updateLeftBar(leftBarCfg);
      updateRightBar(rightBarCfg);

      // Auto-close the drawer after navigation to avoid leaving it open
      // on the next page — only when the caller opts in via closeDrawerOnNavigate.
      if (closeDrawerOnNavigate && drawerInstance && drawerInstance.close) {
        drawerInstance.close();
      }

      if (lazyPending) {
        loadLazyRoute(routeConfig)
          .then(() => {
            if (renderToken !== bodyRenderToken) return;
            if (routerApi.getCurrentPath() !== nextPath) return;
            updateBody({ repaint });
          })
          .catch((error) => {
            if (renderToken !== bodyRenderToken) return;
            if (routerApi.getCurrentPath() !== nextPath) return;
            reportFailure(error, {
              widgetName: "Scaffold",
              phase: "route",
              route: nextPath,
            });
            paintedLazyPending = false;
            const failureWidget = makeFullSize(lazyErrorScreen(error));
            clearContainer(mainContentContainer, failureWidget);
            if (failureWidget.parentNode !== mainContentContainer) {
              mainContentContainer.appendChild(failureWidget);
            }
          });
      }
    } else {
      const bodyWidget = body ? makeFullSize(toElement(body)) : null;
      clearContainer(mainContentContainer, bodyWidget);
      if (bodyWidget && bodyWidget.parentNode !== mainContentContainer) mainContentContainer.appendChild(bodyWidget);
      animateBodyEntrance(bodyWidget);
      // Static mode mounts the shell zones too. They used to be router-only, so
      // the documented `Scaffold({ appBar, body })` example rendered the body
      // with no top bar, bottom bar or FAB at all.
      // A leftNavBar-only scaffold has no AppBar of its own; on mobile that
      // nav is a drawer with no way to open it. Add the standard menu trigger
      // so the drawer is reachable; the auto-wire below opens it.
      lastShellConfig = { static: true };
      updateDrawer(true);
      updateAppBar(resolveAppBarCfg(originalAppBar !== false));
      updateBottomBar(originalBottomBar !== false);
      updateFab(originalFab !== false);
      if (finalLeftNavBar) updateLeftBar(true);
      if (finalRightNavBar) updateRightBar(true);
    }
  };

  /**
   * Builds the full DOM structure of the scaffold from scratch.
   * Called once on creation. Also attaches the drawer instance to the container
   * so external code can call container.openDrawer() / container.closeDrawer().
   */
  const buildStructure = () => {
    while (container.firstChild) container.removeChild(container.firstChild);

    // AppBar zone — pinned at the top, does not scroll.
    appBarContainer = document.createElement("div");
    appBarContainer.style.flexShrink = "0";
    container.appendChild(appBarContainer);

    // Middle row — contains optional sidebars and the scrollable body.
    const mainArea = document.createElement("div");
    mainArea.style.display = "flex";
    mainArea.style.flex = "1";
    mainArea.style.flexDirection = "row";
    mainArea.style.overflow = "hidden";
    mainArea.style.minHeight = "0";
    container.appendChild(mainArea);

    if (finalLeftNavBar) {
      leftNavBarContainer = document.createElement("div");
      leftNavBarContainer.style.width = toREM(finalLeftWidth);
      leftNavBarContainer.style.flexShrink = "0";
      leftNavBarContainer.style.overflow = "auto";
      leftNavBarContainer.style.height = "100%";
      // Hidden by default; updateLeftBar(true) makes it visible.
      leftNavBarContainer.style.display = "none";
      mainArea.appendChild(leftNavBarContainer);
    }

    // Main content area — takes remaining horizontal space.
    mainContentContainer = document.createElement("div");
    mainContentContainer.style.flex = "1";
    mainContentContainer.style.display = "flex";
    mainContentContainer.style.flexDirection = "column";
    mainContentContainer.style.overflow = "auto";
    mainContentContainer.style.minHeight = "0";
    // A screen change moves focus here (programmatically: -1 keeps it out of
    // the Tab order), and the marker is how a test finds the scroller.
    mainContentContainer.setAttribute("data-scaffold-body", "1");
    mainContentContainer.setAttribute("tabindex", "-1");
    mainArea.appendChild(mainContentContainer);

    if (finalRightNavBar) {
      rightNavBarContainer = document.createElement("div");
      rightNavBarContainer.style.width = toREM(finalRightWidth);
      rightNavBarContainer.style.flexShrink = "0";
      rightNavBarContainer.style.overflow = "auto";
      rightNavBarContainer.style.height = "100%";
      rightNavBarContainer.style.display = "none";
      mainArea.appendChild(rightNavBarContainer);
    }

    // Bottom bar zone — pinned at the bottom, does not scroll.
    bottomBarContainer = document.createElement("div");
    bottomBarContainer.style.flexShrink = "0";
    container.appendChild(bottomBarContainer);

    // FAB slot — absolutely positioned so it floats above content.
    fabContainer = document.createElement("div");
    fabContainer.style.position = "absolute";
    fabContainer.style.bottom = toREM(16);
    fabContainer.style.right = toREM(16);
    fabContainer.style.zIndex = "10";
    container.appendChild(fabContainer);

    // Install the top-level drawer before the first route resolves. Router
    // routes may replace or disable it in updateBody().
    updateDrawer(true);

    if (finalLeftNavBar) updateLeftBar(true);
    if (finalRightNavBar) updateRightBar(true);
    updateBody();
  };

  // Subscribe to router changes so the body re-renders on navigation.
  if (isRouterMode) {
    unsubscribe = routerApi.subscribe(() => {
      updateBody();
      for (const handler of routeChangeHandlers) handler(routerApi.getCurrentPath());
    });
  }

  // A theme flip repaints the whole shell: body widgets and bar factories
  // bake token colors in at build time, so without this the chrome keeps
  // yesterday's palette (the canvas looked right while the bars stayed on
  // the old theme).
  unsubscribeTheme = subscribeTheme(() => {
    // The shell repaints by rebuilding the body: the colors are in the widgets.
    updateBody({ repaint: true });
  });

  buildStructure();
  applyNavVisibility();
  if (adaptiveNavActive) {
    // Crossing `navBreakpoint` (a rotated tablet, a resized window) switches
    // between the sidebar and the bottom bar instead of keeping whichever one
    // existed at boot.
    const offAdaptive = onBreakpointChange(() => applyNavVisibility());
    if (typeof container.onUnmount === "function") container.onUnmount(offAdaptive);
  }

  // The scaffold's own teardown is one more unmount disposer, never a second
  // cleanup authority: widget-structure.md rules 8-9 forbid patching
  // `_cleanup`, and the engine's lifecycle observer already fires `onUnmount`
  // for every removed descendant, so a private MutationObserver is redundant.
  container.onUnmount(() => {
    if (unsubscribe) unsubscribe();
    if (unsubscribeTheme) unsubscribeTheme();
    clearContainer(appBarContainer);
    clearContainer(mainContentContainer);
    clearContainer(bottomBarContainer);
    clearContainer(fabContainer);
    clearContainer(leftNavBarContainer);
    clearContainer(rightNavBarContainer);
    // `destroy()` releases the viewport-resize listener, the Escape key handler
    // and the pending close timer, then removes the node itself. Removing only
    // the node (the previous behaviour) left all three behind, so every rebuilt
    // scaffold leaked one more listener and one more body child.
    if (typeof container._drawer?.destroy === "function") {
      container._drawer.destroy();
    } else if (container._drawer?.parentNode) {
      container._drawer.parentNode.removeChild(container._drawer);
    }
  });

  /**
   * Programmatically replace the left sidebar content at runtime.
   * Accepts the same values as the internal `updateLeftBar` helper.
   *
   * @param {boolean|HTMLElement|Function} cfg
   */
  /**
   * Runs on every navigation of this shell (router mode).
   *
   * @param {(path: string) => void} handler
   * @returns {() => void} Unsubscribe.
   */
  container.onRouteChange = (handler) => {
    if (typeof handler !== "function") return () => {};
    routeChangeHandlers.add(handler);
    return () => routeChangeHandlers.delete(handler);
  };

  container.updateLeftNavBar = updateLeftBar;

  /**
   * Programmatically replace the right sidebar content at runtime.
   *
   * @param {boolean|HTMLElement|Function} cfg
   */
  container.updateRightNavBar = updateRightBar;

  /**
   * Resize the left sidebar at runtime without rebuilding the scaffold.
   *
   * @param {number|string} w - New width (number = pixels, string = CSS value).
   */
  container.setLeftNavBarWidth = (w) => {
    if (leftNavBarContainer)
      leftNavBarContainer.style.width = toREM(w);
  };

  /**
   * Resize the right sidebar at runtime without rebuilding the scaffold.
   *
   * @param {number|string} w - New width (number = pixels, string = CSS value).
   */
  container.setRightNavBarWidth = (w) => {
    if (rightNavBarContainer)
      rightNavBarContainer.style.width = toREM(w);
  };

  /**
   * Repaints only the shell chrome after a breakpoint crossing: the sidebar
   * slot, the drawer source, the app bar menu, the bottom bar and the FAB,
   * without touching the body or its state. Internal to Scaffold's adaptive
   * wrapper.
   */
  container._fbRefreshShell = () => {
    if (!lastShellConfig || lastShellConfig.static) {
      updateDrawer(true);
      updateAppBar(resolveAppBarCfg(originalAppBar !== false));
      updateBottomBar(originalBottomBar !== false);
      updateFab(originalFab !== false);
      if (finalLeftNavBar) updateLeftBar(true);
      if (finalRightNavBar) updateRightBar(true);
      return;
    }
    updateDrawer(lastShellConfig.drawerCfg);
    updateAppBar(resolveAppBarCfg(lastShellConfig.appBarCfg));
    updateBottomBar(lastShellConfig.bottomBarCfg);
    updateFab(lastShellConfig.fabCfg);
    updateLeftBar(lastShellConfig.leftBarCfg);
    updateRightBar(lastShellConfig.rightBarCfg);
  };

  return container;
};

/**
 * Scaffold is adaptive by default: on a phone (width under the framework's
 * `md` step) the left navigation becomes an off-canvas
 * Drawer and the right one is dropped; on a wide screen the left navigation is
 * a pinned CollapsibleSideBar and the right one shows too. `forceMobile` /
 * `forceDesktop` lock a layout for testing.
 *
 * @param {ScaffoldProps} props
 * @returns {HTMLElement} The scaffold element.
 */
export const Scaffold = (props = {}) => {
  const {
    appBar,
    body,
    bottomBar,
    fab,
    drawer: originalDrawer,
    leftNavBar: originalLeftNavBar,
    leftNavBarWidth = 260,
    leftNavBarHeader = null,
    leftNavBarHeaderCollapsed = null,
    rightNavBar: originalRightNavBar,
    rightNavBarWidth = 260,
    routes,
    backgroundColor = colors.background,
    forceMobile = false,
    forceDesktop = false,
    navBreakpoint = "md",
    ...rest
  } = props;

  // The width is the framework's own `md` step by default, so the scaffold and
  // every `atLeast("md")` in the app answer to the same line. Width only: a UA
  // check would keep a rotated phone (wide, but a phone UA) in the mobile
  // layout while the app already switched to its wide shell.
  const isMobileNow = () =>
    forceMobile || (!forceDesktop && !atLeast(navBreakpoint));
  let modeMobile = isMobileNow();
  const callNav = (source) => (typeof source === "function" ? source() : source);

  // The left navigation is always the drawer source on a narrow screen,
  // whether or not a bottom bar exists: with a bottom bar the drawer is opened
  // from the app bar hamburger, without one from the hamburger FAB.
  let cachedDrawer = null;
  let cachedDrawerContent = null;
  const buildMobileDrawer = () => {
    if (cachedDrawer && cachedDrawer.element && !document.body.contains(cachedDrawer.element)) {
      cachedDrawer = null;
      cachedDrawerContent = null;
    }
    if (cachedDrawer) {
      // A crossing back to desktop may have moved the header or the content
      // back into the sidebar. Put them back in the drawer when it is shown
      // again instead of leaving the drawer empty.
      const bodyList = cachedDrawerContent
        ? Array.isArray(cachedDrawerContent)
          ? cachedDrawerContent
          : [cachedDrawerContent]
        : [];
      const headerMoved =
        leftNavBarHeader &&
        leftNavBarHeader.nodeType &&
        !cachedDrawer.element.contains(leftNavBarHeader);
      const bodyMoved = bodyList.some(
        (node) => node && node.nodeType && !cachedDrawer.element.contains(node),
      );
      if (headerMoved || bodyMoved) {
        cachedDrawer.updateContent({
          header: leftNavBarHeader,
          body: bodyList,
          footer: null,
        });
      }
      return cachedDrawer;
    }
    if (!originalLeftNavBar) return cachedDrawer;
    const content = callNav(originalLeftNavBar);
    if (!content) return null;
    cachedDrawerContent = content;
    cachedDrawer = Drawer({
      header: leftNavBarHeader,
      // `leftNavBar` may itself be a list, so it is flattened: a nested
      // array would reach `children` as one item and break the append.
      body: Array.isArray(content) ? content : [content],
      footer: null,
      position: "left",
      width: leftNavBarWidth,
      // Same nav theme as the sidebar (Ajustes): glass is translucent.
      bgColor:
        typeof document !== "undefined" && document.body?.dataset?.nav === "glass"
          ? colors.glass
          : colors.surface,
      borderRadius: 24,
      elevation: 4,
      closeOnOverlayClick: true,
      closeOnEsc: true,
    });
    if (cachedDrawer?.element && !document.body.contains(cachedDrawer.element)) {
      document.body.appendChild(cachedDrawer.element);
    }
    return cachedDrawer;
  };

  let cachedLeftBar = null;
  const buildDesktopLeft = () => {
    if (cachedLeftBar || !originalLeftNavBar) return cachedLeftBar;
    const content = callNav(originalLeftNavBar);
    if (!content) return null;
    // An app that already built its own CollapsibleSideBar (its own rail,
    // pin and header) owns the slot: wrapping it again would nest two bars.
    cachedLeftBar = content?._fbCollapsibleSideBar
      ? content
      : CollapsibleSideBar({
          expanded: true,
          widthExpanded: leftNavBarWidth,
          widthCollapsed: 70,
          bgColor: colors.surface,
          borderRight: `1px solid ${colors.border}`,
          // An icon rail: collapsed, the icons stay visible and tappable.
          keepContentWhenCollapsed: true,
          header: leftNavBarHeader,
          collapsedHeader: leftNavBarHeaderCollapsed,
          children: content,
        });
    return cachedLeftBar;
  };

  let cachedRightBar = null;
  const buildDesktopRight = () => {
    if (cachedRightBar || !originalRightNavBar) return cachedRightBar;
    const content = callNav(originalRightNavBar);
    if (!content) return null;
    cachedRightBar = CollapsibleSideBar({
      expanded: true,
      widthExpanded: rightNavBarWidth,
      widthCollapsed: 50,
      bgColor: colors.surface,
      // Only the border facing the content: the sidebar's own right border
      // plus this left one drew a double line.
      borderRight: "none",
      borderLeft: `1px solid ${colors.border}`,
      children: content,
    });
    return cachedRightBar;
  };

  // The drawer source resolves against the live mode: on a narrow screen a
  // left navigation becomes the drawer (an explicit drawer still wins), on a
  // wide screen the explicit drawer is the only one.
  const drawerForShell = () =>
    modeMobile ? originalDrawer || buildMobileDrawer() : originalDrawer;

  const scaffoldEl = baseScaffold({
    appBar,
    drawer: drawerForShell,
    // Functions, not fixed widgets: baseScaffold re-evaluates them on every
    // repaint, so crossing the breakpoint can swap the slot in place.
    leftNavBar: originalLeftNavBar ? () => (modeMobile ? false : buildDesktopLeft()) : null,
    rightNavBar: originalRightNavBar ? () => (modeMobile ? false : buildDesktopRight()) : null,
    bottomBar,
    fab,
    body: routes || body,
    backgroundColor,
    forceMobile,
    forceDesktop,
    navBreakpoint,
    ...rest,
  });

  // Crossing the breakpoint (rotation, resized window) repaints only the
  // chrome: the sidebar becomes the drawer (and back), the app bar swaps its
  // hamburger, and the FAB appears/disappears in step with the bottom bar.
  if (!forceMobile && !forceDesktop && typeof window !== "undefined" && (originalLeftNavBar || originalRightNavBar)) {
    const applyMode = () => {
      const nowMobile = isMobileNow();
      if (nowMobile === modeMobile) return;
      modeMobile = nowMobile;
      // The desktop slot element may have been cleaned up when entering the
      // mobile layout; the next desktop paint builds a fresh one.
      cachedLeftBar = null;
      scaffoldEl.closeDrawer?. ();
      scaffoldEl._fbRefreshShell?.();
    };
    const offMode = onBreakpointChange(() => applyMode());
    if (typeof scaffoldEl.onUnmount === "function") scaffoldEl.onUnmount(offMode);
  }

  return scaffoldEl;
};

export default Scaffold;
