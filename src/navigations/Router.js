// navigations/Router.js
/**
 * Router Module — client-side routing for the flet-box framework.
 *
 * Provides a simple, push-state-based router with support for:
 * - Static routes: `/about`, `/settings/profile`
 * - Dynamic segments: `/user/:id`, `/post/:slug/comments`
 * - Wildcard / 404 routes: `*` or `/404`
 * - Query string parameters
 * - Deployment base paths (`/repo-name/`) for static hosts like GitHub Pages
 * - Browser history integration (pushState / popstate)
 * - Observer pattern (subscribe/notify) so layout shells like Scaffold can
 *   re-render when the route changes.
 *
 * All state is module-level, making the router a singleton. Initialize it
 * once (typically inside Scaffold) via `initRouter` before using any
 * navigation helpers.
 */

import { parseQuery, buildQuery } from "../tools/url.js";
import { dropKeptScreen, keptIdentities } from "../core/keepAlive.js";
import { recordBreadcrumb } from "../services/errorJournal.js";

/**
 * The router's state. One object per router: the module-level exports work on
 * the default one, and createRouter() gives an embedded app its own.
 */
const createRouterState = () => ({
  routes: {},
  routeTitles: {},
  appTitle: "",
  hashMode: false,
  currentPath: "/",
  history: [],
  popStateFromGoBack: false,
  listeners: [],
  currentParams: {},
  currentQuery: {},
  currentState: {},
  guards: new Set(),
  guardDepth: 0,
  removePopStateListener: null,
  basePath: "",
});

/** The router the module-level exports talk to. */
let routerState = createRouterState();

/**
 * Run `fn` against `own`, then put the previous state back. Every router
 * function is synchronous, so nested calls (a listener that navigates) cannot
 * interleave two states.
 */
const withState = (own, fn) => {
  const previous = routerState;
  routerState = own;
  try {
    return fn();
  } finally {
    routerState = previous;
  }
};

/** The address of a route, in the mode this app uses. */
const urlFor = (path, search = "") => {
  const suffix = search ? `?${search}` : "";
  return routerState.hashMode
    ? `#${withBase(path)}${suffix}`
    : `${withBase(path)}${suffix}`;
};

// The flattened form of each route map object (see initRouter): the same map
// object keeps the same entry identities.
const routeMaps = new WeakMap();

const titleFor = (path) => {
  if (!path) return null;
  if (routerState.routeTitles[path]) return routerState.routeTitles[path];
  const match = findMatchingRoute(path);
  return (match && routerState.routeTitles[match.pattern]) || null;
};

const syncDocumentTitle = () => {
  if (typeof document === "undefined") return;
  const name = titleFor(routerState.currentPath);
  if (!name && !routerState.appTitle) return;
  document.title = [name, routerState.appTitle].filter(Boolean).join(" · ");
};



// ========== UTILITIES ==========

/**
 * Match a route pattern containing `:param` segments against a concrete path.
 * Returns the extracted param map, or an empty object if the path does not match.
 *
 * @param {string} pattern - Route pattern, e.g. "/user/:id/post/:slug".
 * @param {string} path - Concrete path, e.g. "/user/42/post/hello-world".
 * @returns {Object.<string, string>} Extracted param values keyed by param name.
 */
const extractParams = (pattern, path) => {
  const patternParts = pattern.split("/");
  const pathParts = path.split("/");
  const params = {};

  for (let i = 0; i < patternParts.length; i++) {
    const part = patternParts[i];
    // The catch-all takes whatever is left, so it is the last segment.
    if (part === "*") {
      params["*"] = decodeURIComponent(pathParts.slice(i).join("/"));
      return params;
    }
    const optional = part.startsWith(":") && part.endsWith("?");
    const paramName = part.startsWith(":")
      ? part.slice(1, optional ? -1 : undefined)
      : null;
    if (paramName) {
      const segment = pathParts[i];
      if (segment === undefined || segment === "") {
        // An optional tail may simply not be there; a required one fails.
        if (optional) continue;
        return null;
      }
      params[paramName] = decodeURIComponent(segment);
      continue;
    }
    if (part !== pathParts[i]) return null;
  }

  // Every pattern segment matched: nothing may be left over.
  if (pathParts.slice(patternParts.length).some((segment) => segment !== "")) {
    return null;
  }
  return params;
};

/**
 * Strip the query string from a path, returning only the path component.
 *
 * @param {string} path - Path, possibly with a "?query" suffix.
 * @returns {string} Path without the query string.
 */
const cleanPath = (path) => {
  const queryIndex = path.indexOf("?");
  return queryIndex === -1 ? path : path.slice(0, queryIndex);
};

/**
 * Find the registered route that matches a given path.
 * Tries an exact match first, then scans for patterns with dynamic segments.
 *
 * @param {string} path - Concrete path to resolve.
 * @returns {{route: *, params: Object, pattern: string}|null}
 *   Matched route entry and extracted params, or null if no match found.
 */
const findMatchingRoute = (path) => {
  const cleanPathStr = cleanPath(path);

  // Fast path: exact match.
  if (routerState.routes[cleanPathStr]) {
    return { route: routerState.routes[cleanPathStr], params: {}, pattern: cleanPathStr };
  }

  // Slow path: scan patterns for dynamic segments, a catch-all or an
  // optional tail. A match with no params is still a match (null is the miss).
  for (const [pattern, route] of Object.entries(routerState.routes)) {
    if (pattern.includes(":") || pattern.includes("*")) {
      const params = extractParams(pattern, cleanPathStr);
      if (params !== null) {
        return { route, params, pattern };
      }
    }
  }
  return null;
};

// ========== DEPLOYMENT BASE PATH ==========

/**
 * Normalize a deployment base to "" or "/segment(s)" with no trailing slash.
 *
 * @param {string|null|undefined} base - e.g. "/", "flet-box-docs", "/flet-box-docs/".
 * @returns {string} "" for a root-hosted app, otherwise a leading-slash prefix.
 */
const normalizeBase = (base) => {
  if (!base) return "";
  let out = String(base).trim();
  if (!out.startsWith("/")) out = `/${out}`;
  out = out.replace(/\/+$/, "");
  return out === "/" ? "" : out;
};

/**
 * Build a browser URL from an app-relative path by prefixing the base.
 *
 * @param {string} path - App-relative path, possibly with a query string.
 * @returns {string} Path as seen by the browser.
 */
const withBase = (path) => `${routerState.basePath}${path}`;

/**
 * Remove the deployment base from a browser URL path.
 *
 * @param {string} path - Path as seen by the browser.
 * @returns {string} App-relative path.
 */
const stripBase = (path) =>
  routerState.basePath && path.startsWith(routerState.basePath)
    ? path.slice(routerState.basePath.length) || "/"
    : path;

/**
 * Work out which prefix of a browser path is the deployment base.
 *
 * Static hosts such as GitHub Pages serve a project site under
 * `/<repo>/`, so `location.pathname` is `/<repo>/<route>` while the app's
 * route map only knows `/<route>`. Scanning prefixes from the shortest one
 * and returning the first whose remainder matches a registered route keeps
 * root-hosted apps untouched (`base` resolves to "").
 *
 * @param {string} rawPath - Browser path, including any base prefix.
 * @returns {string} Normalized base, or "" when no prefix yields a match.
 */
const detectBase = (rawPath) => {
  const clean = cleanPath(rawPath);
  if (findMatchingRoute(clean)) return "";

  const segments = clean.split("/").filter(Boolean);
  // i === segments.length covers the bare subpath root ("/repo/"), where the
  // remainder is the app's own "/" route.
  for (let i = 1; i <= segments.length; i++) {
    const candidate = `/${segments.slice(0, i).join("/")}`;
    const rest = segments.slice(i);
    const remainder = rest.length ? `/${rest.join("/")}` : "/";
    if (findMatchingRoute(remainder)) return normalizeBase(candidate);
  }
  return "";
};

/**
 * Resolve the deployment base for the current document.
 *
 * Precedence: explicit `base` option > `window.__FLETBOX_BASE__` (only when
 * the live URL actually sits under it, so the same bundle works when
 * packaged by Capacitor at the origin root) > auto-detection from the URL.
 *
 * @param {string|null|undefined} explicitBase - Base passed to initRouter.
 * @param {string} rawPath - Browser path the app is being entered on.
 * @returns {string} Normalized base.
 */
const resolveBase = (explicitBase, rawPath) => {
  const explicit = normalizeBase(explicitBase);
  if (explicit) return explicit;

  if (typeof window !== "undefined") {
    const declared = normalizeBase(window.__FLETBOX_BASE__);
    if (declared && (rawPath === `${declared}/` || rawPath.startsWith(`${declared}/`))) {
      return declared;
    }
  }
  return detectBase(rawPath);
};

// ========== LAZY ROUTES ==========

/**
 * Loaded lazy route results keyed by the loader function. A lazy route runs its
 * loader once, when first visited, and every later visit reuses the record.
 */
const lazyRouteCache = new WeakMap();

/** The loader of a lazy route entry, or null for any other route value. */
const lazyLoaderOf = (entry) =>
  entry && typeof entry === "object" && typeof entry.lazy === "function"
    ? entry.lazy
    : null;

/** Unwrap an ES module namespace to its default export, leaving anything else. */
const unwrapLazyModule = (loaded) => {
  if (
    loaded &&
    typeof loaded === "object" &&
    !(typeof HTMLElement !== "undefined" && loaded instanceof HTMLElement) &&
    "default" in loaded
  ) {
    return loaded.default;
  }
  return loaded;
};

/**
 * Wraps a dynamic-import loader as a route entry. The loader is not called
 * until the route is first visited; its resolved default export (or value) is
 * cached for later visits, and the resulting entry accepts every route config
 * field (`transition`, `keepAlive`, `key`, shell visibility, …).
 *
 * In a bundled build the dynamic import stays inside the single OTA bundle:
 * esbuild inlines it when the app is built without code splitting, so the
 * lazy route trades startup work and parse cost, not the OTA file layout.
 *
 * @param {() => Promise<*>|*} loader - Returns a screen component/widget or a module with `default`.
 * @param {Object} [options={}] - Route config fields merged onto the entry.
 * @returns {Object} A route entry carrying `lazy`.
 */
export const lazyRoute = (loader, options = {}) => {
  if (typeof loader !== "function") {
    throw new TypeError("lazyRoute(loader, options): loader must be a function");
  }
  return {
    ...(options && typeof options === "object" ? options : {}),
    lazy: loader,
  };
};

/**
 * The already-resolved value of a lazy route, or `undefined` while it is not
 * loaded. Scaffold reads this synchronously so a cached route paints without
 * a loading state.
 *
 * @param {Object} entry - Route entry with a `lazy` loader.
 * @returns {*} The resolved component/widget, or `undefined`.
 */
export const peekLazyRoute = (entry) => {
  const loader = lazyLoaderOf(entry);
  if (!loader) return undefined;
  return lazyRouteCache.get(loader)?.value;
};

/**
 * Starts (or reuses) the loader of a lazy route. A rejected load is evicted so
 * a later visit can retry instead of replaying the rejected promise forever.
 *
 * @param {Object} entry - Route entry with a `lazy` loader.
 * @returns {Promise<*>} Resolves with the component/widget.
 */
export const loadLazyRoute = (entry) => {
  const loader = lazyLoaderOf(entry);
  if (!loader) return Promise.resolve(null);
  const existing = lazyRouteCache.get(loader);
  if (existing) return existing.promise;
  const record = { value: undefined, promise: null };
  record.promise = Promise.resolve()
    .then(() => loader())
    .then((loaded) => {
      const value = unwrapLazyModule(loaded);
      if (value === undefined || value === null) {
        throw new TypeError("lazyRoute: the loader resolved to no component");
      }
      record.value = value;
      return value;
    })
    .catch((error) => {
      lazyRouteCache.delete(loader);
      throw error;
    });
  // The caller may navigate away before this settles; keep the rejection
  // handled on the shared promise while the caller still receives it.
  record.promise.catch(() => {});
  lazyRouteCache.set(loader, record);
  return record.promise;
};

// ========== INITIALIZATION ==========

/**
 * Bootstrap the router with a route map and an optional starting path.
 *
 * Reads the current browser URL when no `initialPath` is provided, so
 * deep-links work correctly on first page load. Also attaches a `popstate`
 * listener so the browser's back/forward buttons trigger re-renders.
 *
 * Call this once — typically inside the Scaffold component — before
 * navigating or subscribing.
 *
 * @param {Object.<string, *>} routesConfig - Map of path patterns to components/config.
 * @param {string|null} [initialPath=null] - Override the starting path; defaults to window.location.pathname.
 * @param {{base?: string}} [options={}] - `base` pins the deployment prefix; auto-detected when omitted.
 */
/** Join a child path onto its layout prefix ("/app" + "/inbox"). */
const joinPath = (prefix, path) => {
  if (!path || path === "/") return prefix || "/";
  const base = prefix === "/" ? "" : prefix;
  const rest = path.startsWith("/") ? path : "/" + path;
  return (base + rest).replace(/\/{2,}/g, "/") || "/";
};

/**
 * Flatten a route map that may nest: an entry with `children` is a layout,
 * and every leaf under it is registered at its full path with a body that
 * renders the leaf inside the layout chain (each layout receives the next
 * one as `outlet`).
 *
 * A flat map comes out as the same map: the leaf entry is kept untouched
 * when there is no layout above it, so route identity does not change.
 */
const flattenRoutes = (map, prefix = "", layouts = [], inherited = null) => {
  const out = {};
  for (const [rawPath, entry] of Object.entries(map || {})) {
    const full = joinPath(prefix, rawPath);
    const isConfig =
      entry &&
      typeof entry === "object" &&
      (entry.children || entry.layout || "body" in entry || typeof entry.lazy === "function");

    if (isConfig && entry.children && typeof entry.children === "object") {
      const layoutFn = entry.layout || entry.body || null;
      const own = { ...(inherited || {}), ...entry };
      delete own.children;
      delete own.layout;
      const childInherited = { ...own };
      delete childInherited.body;
      Object.assign(
        out,
        flattenRoutes(
          entry.children,
          full,
          layoutFn ? [...layouts, layoutFn] : layouts,
          childInherited,
        ),
      );
      continue;
    }

    if (!layouts.length && !inherited) {
      out[full] = entry;
      continue;
    }

    const merged = { ...(inherited || {}) };
    if (isConfig) Object.assign(merged, entry);
    else merged.body = entry;
    // A lazy leaf under layouts: its loader resolves the screen, then the
    // layout chain wraps it exactly as it would wrap a synchronous leaf.
    if (isConfig && typeof entry.lazy === "function") {
      const lazyLeaf = entry.lazy;
      merged.lazy = () =>
        Promise.resolve()
          .then(() => lazyLeaf())
          .then((loaded) => {
            const leaf = unwrapLazyModule(loaded);
            return () => {
              let content = typeof leaf === "function" ? leaf() : leaf;
              for (let i = layouts.length - 1; i >= 0; i--) {
                content = layouts[i]({ outlet: content });
              }
              return content;
            };
          });
      out[full] = merged;
      continue;
    }
    const leaf = merged.body;
    merged.body = () => {
      let content = typeof leaf === "function" ? leaf() : leaf;
      // Innermost layout first: each one wraps what the next returned.
      for (let i = layouts.length - 1; i >= 0; i--) {
        content = layouts[i]({ outlet: content });
      }
      return content;
    };
    out[full] = merged;
  }
  return out;
};

export const initRouter = (routesConfig, initialPath = null, options = {}) => {
  // A path that stops existing cannot be visited again: its kept screen
  // would stay mounted (and retained) for the app's life. Only the paths this
  // router owned before are touched, so another embedded router keeps its own.
  const previousRoutes = routerState.routes;
  // The same route map object flattens to the same entries: keeping that
  // identity is what lets a kept screen tell "the same route" from "the same
  // path pointing at another screen".
  let flattened = routeMaps.get(routesConfig);
  if (!flattened) {
    flattened = flattenRoutes(routesConfig);
    if (routesConfig && typeof routesConfig === "object") routeMaps.set(routesConfig, flattened);
  }
  routerState.routes = flattened;
  for (const [gone, entry] of Object.entries(previousRoutes)) {
    // The path is gone, or it now names a different screen.
    if (routerState.routes[gone] !== entry) dropKeptScreen(`path:${gone}`);
  }
  // A key no route declares any more is as gone as a path: its kept screen
  // would otherwise stay mounted (and retained) for the app's life.
  const liveKeys = new Set();
  for (const entry of Object.values(routerState.routes)) {
    if (entry && typeof entry === "object" && entry.key !== undefined) {
      liveKeys.add(`key:${entry.key}`);
    }
  }
  for (const identity of keptIdentities()) {
    if (identity.startsWith("key:") && !liveKeys.has(identity)) dropKeptScreen(identity);
  }
  routerState.hashMode = Boolean(options.hash);

  // Prefer the explicit initialPath; fall back to the live browser URL so
  // that deep-links resolve to the correct route on first load.
  let urlPath = initialPath;
  if (!urlPath && typeof window !== "undefined") {
    urlPath = routerState.hashMode
      ? window.location.hash.replace(/^#/, "").split("?")[0]
      : window.location.pathname;
  }

  // Peel the deployment prefix off the browser URL before matching so a site
  // served under /repo-name/ resolves to its routerState.routes instead of redirecting.
  routerState.basePath = resolveBase(options.base, urlPath || "/");
  routerState.routeTitles = options.titles || {};
  routerState.appTitle = options.appName || "";
  if (urlPath) urlPath = stripBase(urlPath);

  // Last resort: use the first registered route or the root.
  if (!urlPath) {
    urlPath = Object.keys(routerState.routes)[0] || "/";
  }

  // Keep the query available to parseQuery below without leaking it
  // into the path the router stores and prints.
  routerState.currentPath = cleanPath(urlPath);

  // Resolve dynamic params for the initial path.
  const match = findMatchingRoute(routerState.currentPath);
  if (match) {
    routerState.currentParams = match.params;
  } else if (!routerState.routes[routerState.currentPath]) {
    // Unknown route: prefer the app's own 404 screen when it registered one,
    // and only fall back to the first route otherwise. Redirecting straight to
    // the first route meant a deep link to a deleted page landed silently on
    // Home instead of saying it was not found.
    const notFound = routerState.routes["*"] ? "*" : routerState.routes["/404"] ? "/404" : null;
    routerState.currentPath = notFound || Object.keys(routerState.routes)[0] || "/";
    routerState.currentParams = {};
  } else {
    routerState.currentParams = {};
  }

  // Parse any query params present in the current URL.
  routerState.currentQuery =
    typeof window !== "undefined"
      ? parseQuery(
          routerState.hashMode
            ? (window.location.hash.split("?")[1] || "")
            : window.location.search,
        )
      : parseQuery(urlPath);

  // A reload keeps `routerState.history.state`: the entry's data comes back with the path.
  routerState.currentState =
    typeof window !== "undefined" && window.history?.state?.state
      ? window.history.state.state
      : {};

  // Sync browser routerState.history so the address bar reflects the resolved path
  // (handles the case where the user lands on an unknown path that was
  // redirected to the first route above).
  const initialAddress = urlFor(routerState.currentPath);
  if (
    typeof window !== "undefined" &&
    (routerState.hashMode ? window.location.hash : window.location.pathname) !== initialAddress
  ) {
    window.history.replaceState({ path: routerState.currentPath }, "", initialAddress);
  }

  // Listen for browser-native back/forward navigation so the router state
  // stays in sync with the History API.
  if (typeof window !== "undefined") {
    if (routerState.removePopStateListener) routerState.removePopStateListener();
    const owner = routerState;
    const handlePopState = (event) => withState(owner, () => {
      const path =
        event.state?.path ||
        (routerState.hashMode
          ? window.location.hash.replace(/^#/, "").split("?")[0] || "/"
          : stripBase(window.location.pathname));
      const nextQuery = parseQuery(
        routerState.hashMode
          ? (window.location.hash.split("?")[1] || "")
          : window.location.search,
      );
      const nextState = event.state?.state || {};
      if (routerState.popStateFromGoBack) {
        // goBack() already popped the entry it is returning from.
        routerState.popStateFromGoBack = false;
      } else {
        // The browser moved on its own (Back or Forward): the private stack
        // has to move with it, or the next goBack() pops an entry that is
        // ahead and the router state disagrees with the address bar.
        const last = routerState.history[routerState.history.length - 1];
        if (last && last.path === path) routerState.history.pop();
        else
          routerState.history.push({
            path: routerState.currentPath,
            params: routerState.currentParams,
            query: routerState.currentQuery,
          });
      }
      // A query-only navigation (back from ?page=2 to ?page=1) keeps the same
      // path, and it is still a different screen: compare the query too.
      const queryChanged =
        JSON.stringify(nextQuery) !== JSON.stringify(routerState.currentQuery);
      const stateChanged =
        JSON.stringify(nextState) !== JSON.stringify(routerState.currentState);
      if (path !== routerState.currentPath || queryChanged || stateChanged) {
        routerState.currentPath = path;
        const match = findMatchingRoute(routerState.currentPath);
        routerState.currentParams = match?.params || {};
        routerState.currentQuery = nextQuery;
        routerState.currentState = nextState;
        notify();
      }
    });
    window.addEventListener("popstate", handlePopState);
    routerState.removePopStateListener = () =>
      window.removeEventListener("popstate", handlePopState);
  }

  notify();
};

// ========== DYNAMIC ROUTES ==========

/**
 * Register or replace a route after `initRouter` has run. This is what makes
 * runtime-generated screens (an app builder, a CMS, a plugin host) navigable:
 * `goTo` only accepts paths present in the route map.
 *
 * Listeners are notified so shells such as `Scaffold` re-render with the new
 * route; `getCurrentRoute()` starts resolving immediately.
 *
 * @param {string} path - App-relative path or pattern, e.g. "/projects/42".
 * @param {*} component - Component/config to render for that path.
 * @returns {Function} Unregister function for this exact path.
 */
export const registerRoute = (path, component) => {
  const normalized = cleanPath(String(path || ""));
  if (!normalized) return () => {};
  routerState.routes[normalized] = component;
  notify();
  return () => unregisterRoute(normalized);
};

/**
 * Remove a route registered at runtime (or one from the initial map).
 *
 * @param {string} path - Path to remove.
 * @returns {boolean} True when a route was actually removed.
 */
export const unregisterRoute = (path) => {
  const normalized = cleanPath(String(path || ""));
  if (!Object.prototype.hasOwnProperty.call(routerState.routes, normalized)) return false;
  delete routerState.routes[normalized];
  notify();
  return true;
};

/**
 * Snapshot of the whole route map, including dynamic registrations.
 *
 * @returns {Object.<string, *>} Shallow copy; mutating it does not change the router.
 */
export const getRoutes = () => ({ ...routerState.routes });

// ========== NAVIGATION GUARDS ==========

/**
 * Subscribes a guard that runs before every `goTo`/`replace`.
 *
 * This is where authentication, unsaved changes or analytics belong instead of
 * being repeated inside every screen. The guard is synchronous and receives
 * `{ to, from, params, state }`; return `false` to cancel the navigation or a
 * path string to redirect instead. Browser Back/Forward is not guarded: the
 * routerState.history has already moved by the time the router hears it.
 *
 * @param {(context: {to: string, from: string, params: Object, state: Object}) => boolean|string|void} guard
 * @returns {Function} Unsubscribe.
 */
export const beforeEach = (guard) => {
  if (typeof guard !== "function") return () => {};
  routerState.guards.add(guard);
  return () => routerState.guards.delete(guard);
};

/**
 * The route entry a path resolves to (a component or a config object).
 *
 * @param {string} path
 * @returns {*}
 */
const routeEntryFor = (path) => {
  const match = findMatchingRoute(path);
  return match?.route ?? routerState.routes[path];
};

/**
 * Runs the global routerState.guards and the leaving route's own `beforeLeave`.
 *
 * @param {string} to - The path being navigated to.
 * @param {Object} context - Extra data handed to every guard.
 * @returns {{cancelled?: boolean, redirect?: string}|null}
 */
const runNavigationGuards = (to, context) => {
  const from = routerState.currentPath;
  const answerOf = (answer) => {
    if (answer === false) return { cancelled: true };
    if (typeof answer === "string" && answer && answer !== to) {
      return { redirect: answer };
    }
    return null;
  };

  for (const guard of routerState.guards) {
    const decision = answerOf(guard({ to, from, ...context }));
    if (decision) return decision;
  }

  const leaving = routeEntryFor(from);
  if (
    leaving &&
    typeof leaving === "object" &&
    typeof leaving.beforeLeave === "function"
  ) {
    return answerOf(leaving.beforeLeave({ to, from, ...context }));
  }
  return null;
};

// ========== NAVIGATION ==========

/**
 * Navigate to a new route, pushing a new entry onto the routerState.history stack.
 *
 * If the target path does not match any registered route, the router tries
 * to render a wildcard (`*`) or `/404` route instead and logs an error.
 *
 * @param {string} path - Target path (may include a query string, e.g. "/users?page=2").
 * @param {Object.<string, string>} [params={}] - Additional query params merged into the URL's own query string.
 * @param {Object} [state={}] - Data for this routerState.history entry, read back with `useRouteState()`.
 */
export const goTo = (path, params = {}, state = {}) => {
  const queryParams = parseQuery(path);
  const cleanPathStr = cleanPath(path);
  const match = findMatchingRoute(cleanPathStr);
  const nextState = state && typeof state === "object" ? state : {};

  if (match || routerState.routes[cleanPathStr]) {
    const nextQuery = { ...queryParams, ...params };
    // Same location again: this is a remount (a screen re-rendering itself
    // for new state), not a navigation. Pushing here stacked one entry per
    // repeat — a player skipping tracks buried its own back button under
    // duplicates of itself. Repaint in place instead: notify, but neither
    // the internal stack nor the browser routerState.history grows.
    const sameQuery =
      Object.keys(nextQuery).length === Object.keys(routerState.currentQuery).length &&
      Object.keys(nextQuery).every((key) => String(nextQuery[key]) === String(routerState.currentQuery[key]));
    if (cleanPathStr === routerState.currentPath && sameQuery) {
      // Same location, new state: it updates the entry in place instead of
      // stacking a duplicate screen just to carry a different object.
      routerState.currentState = nextState;
      if (typeof window !== "undefined") {
        window.history.replaceState({ path: routerState.currentPath, state: routerState.currentState }, "");
      }
      notify();
      return;
    }

    const decision = runNavigationGuards(cleanPathStr, {
      params: nextQuery,
      state: nextState,
    });
    if (decision?.cancelled) return;
    if (decision?.redirect) {
      if (routerState.guardDepth >= 5) {
        console.warn("[Router] a navigation guard redirected five times; stopping.");
        return;
      }
      routerState.guardDepth++;
      try {
        goTo(decision.redirect, params, nextState);
      } finally {
        routerState.guardDepth--;
      }
      return;
    }

    // Push the current location onto the routerState.history stack before navigating.
    routerState.history.push({
      path: routerState.currentPath,
      params: routerState.currentParams,
      query: routerState.currentQuery,
      state: routerState.currentState,
    });
    routerState.currentPath = cleanPathStr;
    routerState.currentParams = match?.params || {};
    routerState.currentQuery = nextQuery;
    routerState.currentState = nextState;
    recordBreadcrumb("navigate", { detail: cleanPathStr });

    if (typeof window !== "undefined") {
      // The address bar has to carry the merged query: the extra params live in
      // router state, and a reload or a shared link would lose them otherwise.
      const search = buildQuery(routerState.currentQuery);
      window.history.pushState(
        { path: routerState.currentPath, state: routerState.currentState },
        "",
        urlFor(routerState.currentPath, search),
      );
    }
    notify();
  } else {
    console.error(`Route "${cleanPathStr}" does not exist`);
    // Graceful fallback to a wildcard or 404 route when defined. The path has
    // to be the one that actually exists: it used to be "*" whenever either
    // was registered, so an app with only "/404" notified notFound and then
    // resolved no screen at all (getCurrentRoute read routerState.routes["*"] → undefined).
    if (routerState.routes["*"] || routerState.routes["/404"]) {
      routerState.currentPath = routerState.routes["*"] ? "*" : "/404";
      routerState.currentParams = {};
      routerState.currentQuery = {};
      notify({ notFound: true, originalPath: cleanPathStr });
    }
  }
};

/**
 * Navigate to a path by replacing the current routerState.history entry rather than
 * pushing a new one. Useful for redirects that should not appear in the
 * back-button routerState.history (e.g. after a login redirect).
 *
 * @param {string} path - Target path (may include a query string).
 * @param {Object.<string, string>} [params={}] - Additional query params.
 * @param {Object} [state={}] - Data for this routerState.history entry, read back with `useRouteState()`.
 */
export const replace = (path, params = {}, state = {}) => {
  const queryParams = parseQuery(path);
  const cleanPathStr = cleanPath(path);
  const match = findMatchingRoute(cleanPathStr);

  if (match || routerState.routes[cleanPathStr]) {
    const nextState = state && typeof state === "object" ? state : {};
    const decision = runNavigationGuards(cleanPathStr, {
      params: { ...queryParams, ...params },
      state: nextState,
    });
    if (decision?.cancelled) return;
    if (decision?.redirect) {
      if (routerState.guardDepth >= 5) {
        console.warn("[Router] a navigation guard redirected five times; stopping.");
        return;
      }
      routerState.guardDepth++;
      try {
        replace(decision.redirect, params, state);
      } finally {
        routerState.guardDepth--;
      }
      return;
    }
    routerState.currentPath = cleanPathStr;
    routerState.currentParams = match?.params || {};
    routerState.currentQuery = { ...queryParams, ...params };
    routerState.currentState = nextState;

    if (typeof window !== "undefined") {
      // The address bar carries the same merged query the router state holds:
      // writing the bare path lost `params` on the next reload.
      const search = buildQuery(routerState.currentQuery);
      window.history.replaceState(
        { path: routerState.currentPath, state: routerState.currentState },
        "",
        urlFor(routerState.currentPath, search),
      );
    }
    notify();
  }
};

/**
 * Whether goBack() has an entry to return to. A screen opened from a deep
 * link has none, so its back control needs a route of its own instead of a
 * no-op that strands the reader.
 */
export const canGoBack = () => routerState.history.length > 0;

/**
 * Navigate back to the previous entry in the router's internal routerState.history stack.
 * Also triggers `window.history.back()` to keep the browser routerState.history in sync.
 * If the internal stack is empty, this is a no-op.
 */
export const goBack = () => {
  if (routerState.history.length > 0) {
    const previous = routerState.history.pop();
    routerState.currentPath = previous.path;
    routerState.currentParams = previous.params || {};
    routerState.currentQuery = previous.query || {};
    routerState.currentState = previous.state || {};
    if (typeof window !== "undefined") {
      routerState.popStateFromGoBack = true;
      window.history.back();
    }
    notify();
  }
};

/**
 * Navigate forward in the browser's built-in routerState.history (mirrors window.history.forward).
 */
export const goForward = () => {
  if (typeof window !== "undefined") window.history.forward();
};

// ========== STATE READERS ==========

/**
 * Returns the current active path (without query string).
 *
 * @returns {string}
 */
export const getCurrentPath = () => routerState.currentPath;

/**
 * Returns the deployment base the router resolved at init, e.g. "/flet-box-docs".
 * Empty string for a root-hosted app. Use it to build asset or document URLs
 * that must survive being served from a subpath.
 *
 * @returns {string}
 */
export const getBasePath = () => routerState.basePath;

/**
 * Returns a shallow copy of the current dynamic route params.
 * Mutations to the returned object do not affect the router state.
 *
 * @returns {Object.<string, string>}
 */
export const useParams = () => ({ ...routerState.currentParams });

/**
 * Returns a shallow copy of the current query string params.
 *
 * @returns {Object.<string, string>}
 */
export const useQueryParams = () => ({ ...routerState.currentQuery });

/**
 * Returns a shallow copy of the data carried by the current routerState.history entry
 * (what `goTo`/`replace` took as their third argument). It is not in the URL,
 * but survives Back/Forward and a reload.
 *
 * @returns {Object}
 */
export const useRouteState = () => ({ ...routerState.currentState });

/**
 * Returns the component/config registered for the current route.
 *
 * @returns {*} The route value, or undefined when the current path has no match.
 */
export const getCurrentRoute = () => {
  const match = findMatchingRoute(routerState.currentPath);
  return match?.route || routerState.routes[routerState.currentPath];
};

/**
 * Returns a full snapshot of the current route state.
 *
 * @returns {{route: *, params: Object, query: Object, path: string}}
 */
export const getCurrentRouteConfig = () => {
  const match = findMatchingRoute(routerState.currentPath);
  // A snapshot is a copy: handing out the live objects let a caller mutate
  // router state by writing into what looked like a read.
  return {
    route: match?.route || routerState.routes[routerState.currentPath],
    params: { ...routerState.currentParams },
    query: { ...routerState.currentQuery },
    path: routerState.currentPath,
  };
};

/**
 * Look up the component/config registered for any arbitrary path.
 *
 * @param {string} path - Path to look up (exact or dynamic pattern match).
 * @returns {*} The route value, or undefined when not found.
 */
export const getRoute = (path) => {
  const cleanPathStr = cleanPath(path);
  const match = findMatchingRoute(cleanPathStr);
  return match?.route || routerState.routes[cleanPathStr];
};

/**
 * Check whether a given path is currently active.
 *
 * @param {string} path - Path to compare against the current route.
 * @param {boolean} [exact=true] - When false, matches any path that starts with `path`.
 * @returns {boolean}
 */
export const matchesPath = (path, current = routerState.currentPath) => {
  // "/" is the whole app, not a prefix of it: only the root is the root.
  if (!path || path === "/") return current === "/" || current === "";
  const base = path.endsWith("/") ? path.slice(0, -1) : path;
  // A segment boundary decides: /user must not match /users, but /users does
  // stay active on /users/42.
  return current === base || current.startsWith(`${base}/`);
};

export const isActive = (path, exact = true) =>
  exact ? routerState.currentPath === path : matchesPath(path);

/**
 * Build a URL from a pattern with dynamic segments, filling in params and
 * appending a query string.
 *
 * Every occurrence of a segment is filled, and a segment with no value (or an
 * undefined/null one) throws instead of leaving a literal `:name` in the URL.
 * The query is serialized by `buildQuery`, so arrays repeat the key and
 * null/undefined values are skipped, matching what `parseQuery` reads back.
 *
 * @param {string} pattern - Route pattern, e.g. "/user/:id".
 * @param {Object.<string, string>} [params={}] - Values for dynamic segments.
 * @param {Object.<string, string>} [query={}] - Query string params to append.
 * @returns {string} The resolved URL.
 */
export const buildUrl = (pattern, params = {}, query = {}) => {
  const values = params && typeof params === "object" ? params : {};
  const url = String(pattern ?? "").replace(/:([A-Za-z0-9_]+)/g, (_match, key) => {
    const value = values[key];
    if (value === undefined || value === null) {
      throw new Error(`buildUrl: missing param "${key}" for pattern "${pattern}"`);
    }
    return encodeURIComponent(String(value));
  });
  const search = buildQuery(query);
  return search ? `${url}?${search}` : url;
};

// ========== SUBSCRIPTIONS ==========

/**
 * Register a callback to be called whenever the current route changes.
 * The callback receives the new route value, params, query, and any extra
 * data passed to notify() (e.g. `{ notFound: true }`).
 *
 * @param {Function} callback - Called as `callback(route, params, query, extras)`.
 * @returns {Function} Unsubscribe function — call it to stop receiving updates.
 */
export const subscribe = (callback) => {
  routerState.listeners.push(callback);
  return () => {
    routerState.listeners = routerState.listeners.filter((l) => l !== callback);
  };
};

/**
 * Dispatch the current route to all registered routerState.listeners.
 * Called internally after every navigation.
 *
 * @param {Object} [extraParams={}] - Extra context passed through to routerState.listeners.
 */
const notify = (extraParams = {}) => {
  syncDocumentTitle();
  const route = getCurrentRoute();
  routerState.listeners.forEach((cb) =>
    cb(route, routerState.currentParams, routerState.currentQuery, extraParams),
  );
};

/**
 * Tear down the router: remove the popstate listener, clear all state,
 * and unregister all routerState.listeners.
 *
 * Use this during hot-module replacement or when unmounting the root scaffold
 * to prevent stale routerState.listeners from persisting across reloads.
 */
export const clearRouter = () => {
  if (routerState.removePopStateListener) {
    routerState.removePopStateListener();
    routerState.removePopStateListener = null;
  }
  routerState.routes = {};
  routerState.currentPath = "/";
  routerState.history = [];
  routerState.listeners = [];
  routerState.currentParams = {};
  routerState.currentQuery = {};
  routerState.currentState = {};
  routerState.guards = new Set();
  routerState.guardDepth = 0;
  routerState.basePath = "";
  // The next app declares its own; a stale title table would rename its pages.
  routerState.routeTitles = {};
  routerState.appTitle = "";
  routerState.hashMode = false;
};

/**
 * An independent router: its own routes, path, history, guards and listeners.
 *
 * The module-level exports are one default router (what an app uses); an
 * embedded app calls createRouter() and talks to the returned object instead,
 * so two apps on one page never share a location.
 *
 * @param {Object.<string, *>} routesConfig - Route map, as initRouter takes it.
 * @param {string|null} [initialPath] - Defaults to the browser URL.
 * @param {Object} [options] - Same options as initRouter (base, hash, titles…).
 * @returns {Object} The instance: init, goTo, replace, goBack, goForward,
 *   getCurrentPath, getCurrentRoute, isActive, subscribe and clear.
 */
export const createRouter = (routesConfig, initialPath = null, options = {}) => {
  const own = createRouterState();
  const run = (fn) => withState(own, fn);
  run(() => initRouter(routesConfig, initialPath, options));
  return {
    init: (routes, path, opts) => run(() => initRouter(routes, path, opts)),
    goTo: (...args) => run(() => goTo(...args)),
    replace: (...args) => run(() => replace(...args)),
    goBack: () => run(goBack),
    goForward: () => run(goForward),
    getCurrentPath: () => run(getCurrentPath),
    getCurrentRoute: () => run(getCurrentRoute),
    isActive: (path, exact = true) => run(() => isActive(path, exact)),
    subscribe: (callback) => run(() => subscribe(callback)),
    clear: () => run(clearRouter),
  };
};

export default {
  createRouter,
  initRouter,
  registerRoute,
  unregisterRoute,
  getRoutes,
  goTo,
  replace,
  goBack,
  goForward,
  getCurrentPath,
  getBasePath,
  getCurrentRoute,
  getCurrentRouteConfig,
  getRoute,
  isActive,
  subscribe,
  clearRouter,
  useParams,
  useQueryParams,
  buildUrl,
};
