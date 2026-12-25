// src/navigations/index.js
/**
 * Navigation module public API.
 *
 * Re-exports all navigation components and router utilities so consumers
 * can import from a single entry point:
 *
 * @example
 * import { Scaffold, AppBar, Tabs, goTo } from "../navigations/index.js";
 */

export { Scaffold } from "./Scaffold.js";
export { AppBar } from "./AppBar.js";
export { CollapsibleSideBar } from "./CollapsibleSideBar.js";
export {
  Drawer,
  openDrawer,
  closeDrawer,
  toggleDrawer,
  destroyDrawer,
} from "./Drawer.js";
export { BottomBar } from "./BottomBar.js";
export { Tabs } from "./Tabs.js";
export { DrawerItem } from "./DrawerItem.js";
export { shellNav } from "./shellNav.js";
export { AppShell } from "./AppShell.js";
export {
  /** Initialize the router with a route map and an optional starting path. */
  initRouter,
  createRouter,

  /** Wrap a dynamic-import loader as a route entry (loaded on first visit). */
  lazyRoute,
  /** Register or replace a route at runtime; returns an unregister function. */
  registerRoute,
  /** Remove a route at runtime; returns true when something was removed. */
  unregisterRoute,
  /** Snapshot of all registered routes, including runtime additions. */
  getRoutes,
  /** Navigate to a path, pushing a new history entry. */
  goTo,
  canGoBack,
  /** Navigate back in the router's internal history stack. */
  goBack,
  /** Navigate forward using the browser's built-in history. */
  goForward,
  /** Navigate to a path by replacing the current history entry. */
  replace,
  /** Returns the currently active path. */
  getCurrentPath,
  /** Returns the deployment base path, e.g. "/flet-box-docs". */
  getBasePath,
  /** Returns the component/config for the current route. */
  getCurrentRoute,
  /** Returns the full route state (route, params, query, path). */
  getCurrentRouteConfig,
  /** Look up the component/config for any path. */
  getRoute,
  /** Check whether a path matches the current route. */
  isActive,
  /** Subscribe to route change events; returns an unsubscribe function. */
  subscribe,
  /** Returns a copy of the current dynamic path params. */
  useParams,
  /** Returns a copy of the current query string params. */
  useQueryParams,
  /** Returns a copy of the data carried by the current history entry. */
  useRouteState,
  /** Subscribe a guard that runs before every navigation; returns an unsubscribe. */
  beforeEach,
  /** Build a URL from a pattern, params, and query string. */
  buildUrl,
  /** Tear down the router and clear all state and listeners. */
  clearRouter,
} from "./Router.js";
