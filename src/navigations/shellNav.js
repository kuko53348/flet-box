/**
 * @file shellNav.js
 * @description One navigation model, read by every bar of the shell.
 */
import { matchesPath } from "./Router.js";

/**
 * Normalize a nav model and mark the active item once.
 *
 * The four shell bars (drawer, bottom bar, sidebar, app bar) each want the
 * same list in a slightly different shape; deriving it here means a route is
 * declared once and the "where am I" question is answered once, with the
 * router's own segment rule (so /users/42 keeps /users active and "/" is the
 * root only).
 *
 * @param {Array<{ icon?: string, label?: string, path?: string }>} nav
 * @param {Object} [options]
 * @param {string} [options.activePath="/"] - The path to mark (defaults to the router's).
 * @returns {{
 *   activePath: string,
 *   items: Array<{ icon: string, label: string, path: string, active: boolean }>,
 *   active: Object|null,
 *   drawerItems: Array<{ icon: string, label: string, route: string, selected: boolean }>,
 *   bottomBarItems: Array<{ icon: string, label: string, route: string }>,
 *   sidebarItems: Array<{ icon: string, label: string, route: string, selected: boolean }>,
 * }}
 */
export const shellNav = (nav = [], { activePath = "/" } = {}) => {
  const items = (Array.isArray(nav) ? nav : [nav])
    .filter(Boolean)
    .map((item, index) => ({
      icon: item.icon ?? "circle",
      label: item.label ?? "",
      path: item.path ?? `/${index}`,
    }))
    .map((item) => ({ ...item, active: matchesPath(item.path, activePath) }));
  const active = items.find((item) => item.active) ?? null;
  return {
    activePath,
    items,
    active,
    drawerItems: items.map(({ icon, label, path, active: on }) => ({
      icon,
      label,
      route: path,
      selected: on,
    })),
    // A bottom bar reads the same entries; the router marks the active one.
    bottomBarItems: items.map(({ icon, label, path }) => ({ icon, label, route: path })),
    sidebarItems: items.map(({ icon, label, path, active: on }) => ({
      icon,
      label,
      route: path,
      selected: on,
    })),
  };
};
