# Scaffold

## Overview
`Scaffold` is the application shell: a full-viewport flex column (`height: 100vh`, `overflow: hidden`) that mounts an optional `appBar` on top, a main content area in the middle, and a `bottomBar` at the bottom. It can also host a `fab` (absolutely positioned bottom-right), a `drawer` (slide-in panel), and fixed `leftNavBar`/`rightNavBar` side columns. When you pass `routes` — or put a route map in `body` — `Scaffold` turns into a **router shell**: it initializes the router, re-renders the body on navigation, and lets each route override the surrounding bars.

Because it is an `HTMLElement`, you mount the whole app with `runApp(Scaffold({ ... }), "root")`.

## When to use
- Build the skeleton of a real application: top bar, content, bottom bar, and side navigation in one element.
- Use its router mode to render the right screen per URL **and** swap the bars per route.
- Give the app a fixed background and wrap a full-height layout without managing `height: 100vh` yourself.

## Import

```javascript
import { Scaffold, AppBar, Text, colors } from "flet-box";
```

## Basic example

The smallest useful version. Start here if this widget is new to you.

```javascript
import { Scaffold, AppBar, Text } from "flet-box";

const app = Scaffold({
  appBar: AppBar({ title: "My App" }),
  body: Text({ text: "Welcome", size: 24, padding: 24 }),
});
```

## Props

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `appBar` | Widget or boolean | — | Top bar. Pass `AppBar(...)`. `false` hides the top slot and any per-route top bar. |
| `adaptiveNav` | boolean | `true` | With both `leftNavBar` and `bottomBar`, show one at a time: the sidebar from `navBreakpoint` up, the bottom bar below it, re-evaluated on every viewport crossing. `false` keeps both. On narrow screens any `leftNavBar` (including a `CollapsibleSideBar`) is also the drawer source: with a `bottomBar` the app bar gets a hamburger menu; without one a hamburger FAB opens the drawer. |
| `navBreakpoint` | `'xs'`/`'sm'`/`'md'`/`'lg'`/`'xl'` | `'md'` | Breakpoint where the sidebar replaces the bottom bar and the left navigation switches between pinned sidebar and drawer. |
| `body` | Widget or route map | — | The main content. Pass a widget, **or** a `{ path: route }` map to enable router mode. |
| `bottomBar` | Widget or boolean | — | Bottom bar (e.g. `BottomBar`). `false` hides it. |
| `fab` | Widget or boolean | — | Floating action button slot, positioned `16px` from the bottom-right. On a narrow screen with a `leftNavBar` and no `bottomBar`, a hamburger FAB is added below the caller's FAB. |
| `drawer` | Widget | — | A `Drawer` instance to embed; also auto-wired to a `menu` icon in the app bar. On narrow screens a `leftNavBar` is used as the drawer when no explicit drawer was passed. |
| `leftNavBar` | Widget | — | Fixed left side column from `navBreakpoint` up; below it becomes the off-canvas drawer. The main area is narrowed by `leftNavBarWidth` only while pinned. |
| `leftNavBarWidth` | number | `260` | Width in pixels of the left column. |
| `leftNavBarHeader` | Widget | — | Brand shown in the sidebar's top row, next to the collapse toggle (in the drawer on a phone). |
| `leftNavBarHeaderCollapsed` | Widget | — | Compact header for the collapsed rail (usually only the icon). |
| `rightNavBar` | Widget | — | Fixed right side column, narrowed by `rightNavBarWidth`. |
| `rightNavBarWidth` | number | `260` | Width in pixels of the right column. |
| `navSideBar` | Widget | — | Legacy alias: routes to `leftNavBar` (or `rightNavBar` when `navSideBarPosition` is `"right"`). |
| `navSideBarWidth` | number | `260` | Legacy width for `navSideBar`. |
| `navSideBarPosition` | `'left'`/`'right'` | `'left'` | Legacy side for `navSideBar`. |
| `routes` | object | — | `{ path: route }` map. Enables router mode (same as passing the map as `body`). |
| `router` | instance | — | A `createRouter()` instance. Enables router mode bound to it instead of the default router (for embedded apps). |
| `basePath` | string | auto | Deployment prefix the router prepends to every route, e.g. `"/flet-box-docs"`. Detected from the current URL when omitted. |
| `backgroundColor` | Color | `colors.background` | Background of the shell. |
| `closeDrawerOnNavigate` | boolean | `false` | When router mode navigates, close the drawer automatically. |
| `forceMobile` | boolean | `false` | Lock the phone layout (drawer, no right nav) whatever the viewport is. |
| `forceDesktop` | boolean | `false` | Lock the wide layout (pinned side bars) whatever the viewport is. |

These are the props specific to `Scaffold`. It also accepts every [common prop](COMMON_PROPS.md); extra props are applied to the root container.

## Adaptive navigation

```javascript
Scaffold({
  appBar: AppBar({ title: "Dashboard" }),
  leftNavBar: () => CollapsibleSideBar({ id: "dashboard", children: menu }),
  // Optional: with a bottom bar the narrow app bar gets the hamburger menu;
  // without one a hamburger FAB opens the drawer.
  bottomBar: () => BottomBar({ items: tabs, useRouter: true }),
  body: Dashboard(),
});
```

- From `navBreakpoint` (default `"md"`) up: the left navigation is the pinned dashboard sidebar and the bottom bar hides (`adaptiveNav: true`).
- Below it: the left navigation becomes a Drawer; the bottom bar shows if there is one. With a `bottomBar`, the app bar gets a hamburger menu; without one, a hamburger FAB opens the drawer.
- Crossing the breakpoint in either direction repaints only the shell chrome (sidebar, drawer, app bar menu, bottom bar and FAB); the body and its state stay mounted.

## Router mode

If you pass a **route map** (via `routes` or as `body`), each route config is an object:

```javascript
import { Scaffold, AppBar, Text } from "flet-box";

Scaffold({
  routes: {
    "/": { body: Text({ text: "Home" }), appBar: AppBar({ title: "Home" }) },
    "/settings": {
      body: Text({ text: "Settings" }),
      appBar: false, // no top bar on this route
    },
  },
});
```

Per-route keys the shell understands: `body` (the screen), `appBar`, `bottomBar`, `fab`, `leftNavBar`, `rightNavBar` — each can be a widget or `false`. Omitted keys fall back to the top-level props, and `undefined` values inherit the shell defaults.

`keepAlive: true` keeps that screen mounted after the first visit: navigating away hides it instead of tearing it down (the shell's own cleanup would otherwise drain its handlers), and coming back shows the same element, with its fields, scroll and open panels intact. It lives as long as the shell, so use it for screens whose state is expensive to rebuild, not for every route. A route `key` is the same idea by identity instead of path: two routes with the same key are one mounted screen (a tab set that shares a header), while `keepAlive` is per path.

> Router mode calls `initRouter(routes, currentUrl)` once and subscribes the shell to router changes, so the body re-renders on `goTo`/back/forward. Read the [Routing guide](../guides/router.md) for the navigation helpers.

Pass `router` (an instance from `createRouter()`) instead of `routes` when the app is embedded beside another one: the shell then reads, subscribes and navigates through that instance, so the two apps never share a location. The instance is initialized by whoever created it (`createRouter(routes, path)`).

## Instance methods

- `updateLeftNavBar(cfg)` — show (`cfg` truthy), hide (`false`), or swap (`widget`) the left column.
- `updateRightNavBar(cfg)` — same for the right column.
- `setLeftNavBarWidth(width)` — resize the left column (pixels or CSS).
- `setRightNavBarWidth(width)` — resize the right column.
- `openDrawer()` / `closeDrawer()` — control the embedded drawer (when one was passed via `drawer`).
- `onRouteChange(handler)` — run on every navigation of this shell (the path is the argument); returns the unsubscribe. It is the shell's own subscription, so an app does not import the global router `subscribe` to hide chrome or reset scroll.

## Examples

### Everyday example

```javascript
import { runApp, Scaffold, AppBar, BottomBar, Text } from "flet-box";

const app = Scaffold({
  appBar: AppBar({ title: "Store" }),
  body: Text({ text: "Catalog" }),
  bottomBar: BottomBar({
    items: [
      { icon: "home", label: "Home" },
      { icon: "shopping_cart", label: "Cart" },
    ],
    useRouter: false,
  }),
});

runApp(app, "root");
```

### Full example

```javascript
import { runApp, Scaffold, AppBar, DrawerItem, Drawer, Text, Icon } from "flet-box";

const app = Scaffold({
  appBar: AppBar({
    title: "Menu",
    leading: Icon({ name: "menu" }), // tapping it opens the drawer
  }),
  drawer: Drawer({
    header: Text({ text: "Account", size: 18, weight: "bold", padding: 16 }),
    body: [DrawerItem({ icon: "home", label: "Home", route: "/" })],
  }),
  leftNavBar: Icon({ name: "dashboard" }),
  body: Text({ text: "Main content" }),
});

runApp(app, "root");
```

## Notes

- The shell is a `<div>` with `display: flex; flex-direction: column; width: 100%; height: 100vh; position: relative; overflow: hidden` — mount it inside a container that fills the screen.
- Side columns and the bottom bar are separate flex slots, not overlays; the content area is `overflow: auto` and expands to the remaining height.
- A `menu` icon in the app bar closes the loop with the drawer: `Scaffold` finds the menu icon (`.material-icons` with text `menu`) and opens the drawer on click, after running any existing handler.
- Route config objects with `body` only (no route keys) work too — the config itself is treated as the screen.
- When a route is missing or a `goTo` targets an unknown path, the router console-logs an error (see the [Routing guide](../guides/router.md) for `*`/`/404` fallbacks).
- `Scaffold` registers a `MutationObserver` on itself and wires `_cleanup` to disconnect it, unsubscribe from the router, and tear down every slot — listeners and observers do not leak when the shell is removed.

## Related widgets
- [AppBar](AppBar.md)
- [Drawer](Drawer.md)
- [BottomBar](BottomBar.md)
- [CollapsibleSideBar](CollapsibleSideBar.md)

---

## Continue reading

- **Previous:** [DroppBox](DroppBox.md) — end of Chapter 7
- **Next:** [AppBar](AppBar.md)
- **Index:** [Widget index](README.md) · [Start here](START_HERE.md)

You are reading **Chapter 8 · App navigation** (1 of 7).