/**
 * @file AppShell.js
 * @description The default shell in one call: the same nav model draws the
 * app bar, the drawer, the bottom bar and the sidebar.
 */
import { Scaffold } from "./Scaffold.js";
import { AppBar } from "./AppBar.js";
import { Drawer } from "./Drawer.js";
import { DrawerItem } from "./DrawerItem.js";
import { BottomBar } from "./BottomBar.js";
import { Column } from "../widgets/Column.js";
import { atLeast } from "../tools/breakpoints.js";
import { getCurrentPath } from "./Router.js";
import { shellNav } from "./shellNav.js";

/**
 * A complete application shell.
 *
 * `nav` is the only navigation model: `shellNav` marks the active entry once
 * and this composes the four bars from it (drawer, sidebar on a wide screen,
 * bottom bar on a narrow one, app bar with the brand or title). Every bar can
 * still be overridden by passing the corresponding Scaffold prop.
 *
 * @param {Object} [props] - The Scaffold props, plus:
 * @param {Array<{ icon?: string, label?: string, path?: string }>} [props.nav=[]]
 * @param {string} [props.brand] - Drawn in the app bar instead of `title`.
 * @param {string} [props.title=""]
 * @param {HTMLElement[]} [props.actions=[]] - App bar actions.
 * @param {number} [props.navWidth=240] - Sidebar width, in framework units.
 * @returns {HTMLElement}
 */
export const AppShell = (props = {}) => {
  const {
    routes,
    body,
    nav = [],
    brand,
    title = "",
    actions = [],
    navWidth = 240,
    ...rest
  } = props;

  // The breakpoint table, not a device guess: md is the line Scaffold uses.
  const wide = atLeast("md");
  const shell = shellNav(nav, { activePath: getCurrentPath() });
  const validActions = Array.isArray(actions)
    ? actions.filter((action) => action instanceof HTMLElement)
    : [];

  const itemFor = (item) => DrawerItem({ icon: item.icon, label: item.label, route: item.route });

  return Scaffold({
    routes,
    body,
    appBar: AppBar({
      title: brand || title,
      ...(validActions.length ? { actions: validActions } : null),
    }),
    drawer: Drawer({ body: shell.drawerItems.map(itemFor) }),
    bottomBar: wide ? null : BottomBar({ items: shell.bottomBarItems, useRouter: true }),
    leftNavBar: wide
      ? Column({
          width: "100%",
          gap: 4,
          children: shell.sidebarItems.map(itemFor),
        })
      : null,
    leftNavBarWidth: navWidth,
    ...rest,
  });
};
