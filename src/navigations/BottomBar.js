// navigations/BottomBar.js
import { WidgetFactory } from "../widget-factory/index.js";
import { Container } from "../widgets/Container.js";
import { Text } from "../widgets/Text.js";
import { Icon } from "../widgets/Icon.js";
import { colors } from "../utils/themes.js";
import { getCurrentPath, subscribe, goTo, isActive as isRouteActive } from "./Router.js";
import { markMotionLoop } from "../animations/motion.js";

/**
 * @typedef {Object} BottomBarItem
 * @property {string} icon - Material Icon name.
 * @property {string} [label] - Display label shown below the icon.
 * @property {string|null} [route] - Router path this tab navigates to.
 *   Defaults to `/<label.toLowerCase()>` when omitted. Set it explicitly to
 *   `null` for an action-only tab: `onPress` fires without navigating and
 *   without stealing the highlighted tab from the real route.
 * @property {Function} [onPress] - Callback fired when the tab is tapped.
 */

/**
 * @typedef {Object} BottomBarProps
 * @property {BottomBarItem[]} [items=[]] - Tab definitions.
 * @property {number} [currentIndex=0] - Initially active tab index (non-router mode).
 * @property {Function} [onTabChange] - Callback fired with the new index whenever the active tab changes.
 * @property {string} [backgroundColor] - Background fill color of the bar.
 * @property {string} [selectedColor] - Icon and label color for the active tab.
 * @property {string} [unselectedColor] - Icon and label color for inactive tabs.
 * @property {boolean} [showLabels=true] - Whether to render text labels below icons.
 * @property {number} [iconSize=24] - Icon size in pixels.
 * @property {number} [height=65] - Bar height in pixels.
 * @property {number} [margin=0] - Uniform outer margin.
 * @property {number} [marginTop=0] - Top margin (overrides margin).
 * @property {number} [marginBottom=0] - Bottom margin (overrides margin).
 * @property {number} [marginLeft=0] - Left margin (overrides margin).
 * @property {number} [marginRight=0] - Right margin (overrides margin).
 * @property {number|string} [borderRadius=0] - Corner radius.
 * @property {number|string} [padding=0] - Inner padding.
 * @property {boolean|string} [shadow=true] - Whether to render a shadow; pass a CSS string for a custom shadow.
 * @property {number} [elevation=2] - Shadow depth (0–5), used when shadow is true.
 * @property {boolean} [useRouter=true] - Sync the active tab with the router instead of tracking an internal index.
 */

/**
 * BottomBar renders a bottom tab bar with icon and optional label tabs.
 *
 * By default (`useRouter=true`) it integrates with the Router module: tapping
 * a tab calls `goTo(route)` and the active highlighting is driven entirely by
 * the current route, keeping the bar in sync with back/forward navigation and
 * programmatic route changes. Set `useRouter=false` to operate in standalone
 * mode where the bar manages its own active index.
 *
 * @param {BottomBarProps} props
 * @returns {HTMLElement} The `<nav>` element, augmented with:
 *   - `setActiveIndex(index: number)` — programmatically activate a tab.
 *   - `getActiveIndex(): number` — returns the currently active tab index.
 *   - `getCurrentRoute(): string|null` — returns the current router path (router mode only).
 */
import { toREM } from "../utils/units.js";
import { injectKeyframes } from "../utils/styleInjector.js";
import { getUiPref, subscribeUiPrefs } from "../utils/uiPrefs.js";
import { SHADOW_LEVELS } from "../tools/shadow.js";

export const BottomBar = (props = {}) => {
  const {
    items = [],
    currentIndex = 0,
    onTabChange,
    backgroundColor = colors.surface,
    selectedColor = colors.primary,
    unselectedColor = colors.textSecondary,
    showLabels = true,
    // When labels show: always, selected or never.
    labelBehavior,
    iconSize = 24,
    height = 65,
    margin = 0,
    marginTop = 0,
    marginBottom = 0,
    marginLeft = 0,
    marginRight = 0,
    borderRadius = 0,
    padding = 0,
    shadow = true,
    elevation = 2,
    useRouter = true,
    // The active plate slides under the selected tab; the bar keeps clear of
    // the iPhone home indicator.
    indicator = true,
    safeArea = true,
    ...rest
  } = props;

  // The behavior wins over showLabels when it is one of its three words.
  const labelMode =
    labelBehavior === "selected" || labelBehavior === "never" || labelBehavior === "always"
      ? labelBehavior
      : showLabels
        ? "always"
        : "never";

  let activeIndex = currentIndex;
  const buttons = [];
  let unsubscribe = null;
  // Tracks whether the initial router sync has been performed so we don't
  // override `activeIndex` from the router on subsequent renders.
  let isRouterSynced = false;

  // Resolve shorthand margin/padding/radius props.
  const finalMarginTop = marginTop || margin;
  const safeMarginBottom = safeArea
    ? `calc(${toREM(marginBottom || margin)} + env(safe-area-inset-bottom))`
    : toREM(marginBottom || margin);
  const finalMarginLeft = marginLeft || margin;
  const finalMarginRight = marginRight || margin;
  const finalBorderRadius =
    toREM(borderRadius);
  const finalPadding = toREM(padding);

  // The framework's depth scale, not a local copy of it (src/tools/shadow.js).
  const boxShadow = shadow === true ? SHADOW_LEVELS[elevation] : shadow || "none";

  const container = WidgetFactory({
    tag: "nav",
    // A page with a sidebar, a tab bar and this bar has three regions called
    // "navigation"; the name is what tells them apart. An app that disagrees can
    // pass its own `aria-label`, which wins below.
    "aria-label": "Main navigation",
    display: "flex",
    width: `calc(100% - ${toREM(finalMarginLeft)} - ${toREM(finalMarginRight)})`,
    height: height,
    backgroundColor: backgroundColor,
    borderRadius: finalBorderRadius,
    marginTop: finalMarginTop,
    marginBottom: safeMarginBottom,
    marginLeft: finalMarginLeft,
    marginRight: finalMarginRight,
    padding: finalPadding,
    boxShadow: boxShadow,
    flexShrink: 0,
    position: "relative",
    overflow: "hidden",
    ...rest,
  });

  // Bar themes: the same bar, dressed differently. The preference lives in
  // uiPrefs (Ajustes → Tab bar), mirrored on `body[data-bartheme]`; the bar
  // repaints live when it changes instead of only reading it once at build.
  // An explicit `barTheme` prop wins over the preference.
  const themeFromProps = props.barTheme || null;
  let barTheme = themeFromProps || getUiPref("bartheme");
  // What the bar looks like with no theme: restoring it is what makes
  // switching back to Solid possible without a rebuild.
  const themeBase = {
    backdropFilter: container.style.backdropFilter,
    backgroundColor: container.style.backgroundColor,
    borderRadius: container.style.borderRadius,
    border: container.style.border,
    boxShadow: container.style.boxShadow,
    marginLeft: container.style.marginLeft,
    marginRight: container.style.marginRight,
    marginBottom: container.style.marginBottom,
    width: container.style.width,
  };
  const paintBarTheme = () => {
    barTheme = themeFromProps || getUiPref("bartheme");
    for (const [key, value] of Object.entries(themeBase)) container.style[key] = value;
    // The chrome themes read the live palette tokens: a literal charcoal glass
    // or neon blue ignored the theme, so in a warm light palette the "glass"
    // bar turned into a dark slab. colors.* follows every palette and accent.
    if (barTheme === "glass") {
      container.style.backdropFilter = "blur(16px)";
      container.style.backgroundColor = colors.glass;
      container.style.borderRadius = toREM(24);
      container.style.border = `1px solid ${colors.glassBorder}`;
    } else if (barTheme === "neon") {
      container.style.backgroundColor = `color-mix(in srgb, ${colors.background} 92%, transparent)`;
      container.style.borderRadius = toREM(999);
      container.style.border = `1px solid ${colors.info}`;
      container.style.boxShadow = `0 0 18px color-mix(in srgb, ${colors.info} 35%, transparent)`;
    } else if (barTheme === "floating") {
      container.style.backgroundColor = `color-mix(in srgb, ${colors.surface} 72%, transparent)`;
      container.style.backdropFilter = "blur(16px)";
      container.style.borderRadius = toREM(999);
      container.style.marginLeft = toREM(12);
      container.style.marginRight = toREM(12);
      container.style.marginBottom = toREM(12);
    }

    // A themed bar is a floating pill: it needs air on every side or the
    // rounded corners sit on the screen edge and read as a flat strip. The
    // container's width already subtracts these margins, so nothing overflows.
    if (barTheme !== "solid") {
      if (!container.style.marginLeft) container.style.marginLeft = toREM(8);
      if (!container.style.marginRight) container.style.marginRight = toREM(8);
      if (!container.style.marginBottom) container.style.marginBottom = toREM(12);
    }
    // The theme can add margins after the initial width was calculated. Recompute
    // the width from the final inline margins, otherwise a floating bar overflows
    // the viewport and its pill is pushed off-centre.
    const marginPx = (value) => {
      const amount = parseFloat(value || "0");
      return String(value || "0").includes("rem") ? amount * 16 : amount;
    };
    const finalLeft = marginPx(container.style.marginLeft);
    const finalRight = marginPx(container.style.marginRight);
    container.style.width = `calc(100% - ${finalLeft}px - ${finalRight}px)`;
  };
  paintBarTheme();

  // The active pill: one plate that slides under the selected tab instead of
  // each tab painting its own. The tabs sit above it, and the bar clips it.
  const pill =
    indicator && items.length
      ? WidgetFactory({
          tag: "div",
          position: "absolute",
          top: 0,
          left: 0,
          height: "100%",
          width: `${100 / items.length}%`,
          borderRadius: finalBorderRadius,
          backgroundColor: `color-mix(in srgb, ${selectedColor} 12%, transparent)`,
          transform: `translateX(${activeIndex * 100}%)`,
          transition: "transform 220ms cubic-bezier(.22, 1, .36, 1)",
          pointerEvents: "none",
          zIndex: 0,
        })
      : null;
  /** Dresses the active plate for the current bar theme. */
  const paintPillTheme = () => {
    if (!pill) return;
    // Animated variants of the active plate (barTheme):
    //  · bounce    – an overshooting spring as it moves, plus a little pop
    //  · neon      – a glowing, bordered lens
    //  · spotlight – a cone of light under the active tab
    //  · glass     – the plate frosts what is under it
    pill.style.transition = "transform 220ms cubic-bezier(.22, 1, .36, 1)";
    pill.style.backgroundColor = `color-mix(in srgb, ${selectedColor} 12%, transparent)`;
    pill.style.background = "";
    pill.style.border = "";
    pill.style.borderRadius = toREM(borderRadius);
    pill.style.boxShadow = "";
    pill.style.backdropFilter = "";
    pill.style.animation = "";
    if (barTheme === "bounce") pill.style.transition = "transform 320ms cubic-bezier(.34, 1.56, .64, 1)";
    if (barTheme === "neon") {
      pill.style.backgroundColor = `color-mix(in srgb, ${colors.info} 18%, transparent)`;
      pill.style.border = `1px solid ${colors.info}`;
      pill.style.boxShadow = `0 0 12px color-mix(in srgb, ${colors.info} 60%, transparent)`;
    }
    if (barTheme === "spotlight") {
      pill.style.background = `radial-gradient(circle at 50% 120%, color-mix(in srgb, ${colors.info} 55%, transparent), transparent 70%)`;
    }
    if (barTheme === "glass") pill.style.backdropFilter = "blur(8px)";
    if (barTheme === "neon-wave") {
      // A distinct wave: the glow rides the edge and pulses, instead of a
      // static lens.
      pill.style.backgroundColor = `color-mix(in srgb, ${colors.info} 14%, transparent)`;
      pill.style.borderRadius = toREM(999);
      pill.style.animation = "fbNeonWave 1.4s ease-in-out infinite alternate";
      markMotionLoop(pill);
      // The keyframes are the engine's to inject: a second <style> here would
      // own a second dedupe set and the same name could be appended twice.
      injectKeyframes(
        "fbNeonWave",
        `from { box-shadow: 0 0 4px color-mix(in srgb, ${colors.info} 45%, transparent); } to { box-shadow: 0 0 20px color-mix(in srgb, ${colors.info} 90%, transparent); }`,
        "fb-neon-wave",
      );
    }
  };
  if (pill) {
    paintPillTheme();
    container.appendChild(pill);
  }

  // One subscription for the whole bar: a Settings change repaints the bar
  // and its plate without rebuilding the app.
  if (!themeFromProps) {
    const offPrefs = subscribeUiPrefs(() => {
      paintBarTheme();
      paintPillTheme();
    });
    container.onUnmount(offPrefs);
  }

  /** Moves the active plate; the transition does the animation. */
  const movePill = (index) => {
    if (!pill) return;
    pill.style.transform = `translateX(${index * 100}%)`;
    // Entrance: the plate lands (a short fade + scale) instead of only
    // sliding, so a tab change reads as one gesture. The transform timing is
    // restated instead of appended: appending grew the transition list on
    // every tab change.
    pill.style.transition = `${barTheme === "bounce" ? "transform 320ms cubic-bezier(.34, 1.56, .64, 1)" : "transform 220ms cubic-bezier(.22, 1, .36, 1)"}, opacity 200ms ease, scale 200ms ease`;
    pill.style.opacity = "0.4";
    pill.style.scale = barTheme === "bounce" ? "1.12" : "0.94";
    clearTimeout(pill._enter);
    pill._enter = setTimeout(() => {
      pill.style.opacity = "1";
      pill.style.scale = "1";
    }, 60);
    if (barTheme === "bounce") {
      pill.style.scale = "1.12";
      clearTimeout(pill._bounce);
      pill._bounce = setTimeout(() => {
        pill.style.scale = "1";
      }, 180);
    }
  };

  /**
   * Mark which tab is the page you are on. The colour says it to an eye and
   * nothing says it to a reader, who otherwise hears a row of identical buttons.
   *
   * @param {number} index - The index of the newly active tab.
   */
  const markActive = (index) => {
    buttons.forEach((btnData, i) => {
      if (i === index) btnData.btn.setAttribute("aria-current", "page");
      else btnData.btn.removeAttribute("aria-current");
    });
  };

  /**
   * Update icon and label colors for the given active tab index.
   * Used exclusively in non-router mode where the bar manages its own state.
   *
   * @param {number} index - The index of the newly active tab.
   */
  const updateActive = (index) => {
    markActive(index);
    movePill(index);
    buttons.forEach((btnData, i) => {
      const isActive = i === index;
      const icon = btnData.btn.querySelector(".material-icons");
      const label = btnData.btn.querySelector(".bottom-nav-label");
      if (icon) icon.style.color = isActive ? selectedColor : unselectedColor;
      if (label) {
        label.style.color = isActive ? selectedColor : unselectedColor;
        label.style.fontWeight = isActive ? "500" : "400";
        if (labelMode === "selected") label.style.display = isActive ? "" : "none";
      }
    });
    if (onTabChange) onTabChange(index);
  };

  /**
   * Re-read the current router path and update icon/label colors to match.
   * Called on every route change event in router mode.
   */
  const updateColorsFromRouter = () => {
    if (!useRouter) return;

    const currentPath = getCurrentPath();
    const previousIndex = activeIndex;
    let foundSelected = false;

    buttons.forEach((btnData, idx) => {
      // Action-only tabs have no page to highlight: they must not resolve as
      // selected just because their derived route happens to be the current one.
      if (btnData.actionOnly) return;
      // A section stays active on its detail pages (/users/42 -> /users).
      const isSelected = isRouteActive(btnData.route, false);
      const color = isSelected ? selectedColor : unselectedColor;

      if (btnData.icon) btnData.icon.style.color = color;
      if (btnData.labelWidget) {
        btnData.labelWidget.style.color = color;
        btnData.labelWidget.style.fontWeight = isSelected ? "500" : "400";
        if (labelMode === "selected") {
          btnData.labelWidget.style.display = isSelected ? "" : "none";
        }
      }

      if (isSelected) { activeIndex = idx; foundSelected = true; }
    });

    // A route no tab owns keeps the last tab instead of leaving the plate
    // off-screen at -1; on a cold load that falls back to the first tab.
    if (!foundSelected) activeIndex = previousIndex >= 0 ? previousIndex : 0;

    markActive(activeIndex);
    movePill(activeIndex);

    // Fire only when the route actually moved the selection. A consumer that
    // navigates from `onTabChange` (the normal case) would otherwise recurse:
    // route change -> callback -> goTo -> route change, until the stack blows.
    // `-1` (no tab owns this route) is not a selection to report.
    if (activeIndex >= 0 && activeIndex !== previousIndex && onTabChange) onTabChange(activeIndex);
  };

  // ========== BUILD TAB BUTTONS ==========
  items.forEach((item, idx) => {
    const actionOnly = item.route === null;
    const itemRoute = actionOnly
      ? null
      : item.route || `/${item.label?.toLowerCase()}`;

    // Determine initial active state — derive from the router path on first
    // render so the correct tab is highlighted when the page loads on a
    // non-root route. Action-only tabs are never pages, so they are skipped.
    let isActive = activeIndex === idx;
    if (useRouter && !isRouterSynced && !actionOnly) {
      if (isRouteActive(itemRoute, false)) {
        isActive = true;
        activeIndex = idx;
      }
    }

    const btn = Container({
      flex: 1,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 4,
      cursor: "pointer",
      padding: "8px 0",
      minWidth: 0,
      maxWidth: "100%",
      overflow: "hidden",
      backgroundColor: "transparent",
      disableTransform: true,
      position: "relative",
      zIndex: 1,
      // Which page you are on has to be said, not only coloured. In router mode
      // `markActive` re-states this on every navigation.
      "aria-current": isActive ? "page" : undefined,
      onclick: () => {
        if (useRouter) {
          if (!actionOnly) goTo(itemRoute);
          if (item.onPress) item.onPress();
        } else {
          // An action-only tab runs its callback but leaves the selected tab alone.
          if (!actionOnly && activeIndex !== idx) {
            activeIndex = idx;
            updateActive(idx);
          }
          if (item.onPress) item.onPress();
        }
      },
    });

    const icon = Icon({
      name: item.icon,
      size: iconSize,
      color: isActive ? selectedColor : unselectedColor,
    });
    // The badge rides the icon, not the tab: it marks what the destination
    // shows (unread, pending) and must stay attached when the label hides.
    const badge =
      item.badge !== undefined && item.badge !== null
        ? WidgetFactory({
            tag: "span",
            text: String(item.badge),
            position: "absolute",
            top: toREM(-4),
            right: toREM(-8),
            minWidth: toREM(15),
            height: toREM(15),
            padding: `0 ${toREM(4)}`,
            borderRadius: toREM(8),
            // The accent pair, not red-on-white: `danger` is a pale red in
            // dark, and white on it measured 2.77:1.
            backgroundColor: colors.primary,
            color: colors.onPrimary,
            fontSize: toREM(9),
            fontWeight: "700",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            lineHeight: 1,
          })
        : null;
    btn.appendChild(
      WidgetFactory({
        tag: "span",
        position: "relative",
        display: "inline-flex",
        child: [icon, badge].filter(Boolean),
      }),
    );

    let labelWidget = null;
    if (labelMode !== "never" && item.label) {
      // FIX: `value` es una prop `special` que `applySpecial` solo maneja
      // en <input>/<textarea>. En un <span> no hace nada → el label quedaba
      // empty. The correct prop for text content is `text`.
      labelWidget = Text({
        text: item.label,
        size: 12,
        color: isActive ? selectedColor : unselectedColor,
        fontWeight: isActive ? "500" : "400",
        className: "bottom-nav-label",
      });
      // Labels must fit their cell, never spill past the bar: ellipsis and a
      // zero-basis min-width let the flex item shrink instead of pushing the
      // last tab past the viewport at 320px.
      labelWidget.style.minWidth = "0";
      labelWidget.style.maxWidth = "100%";
      labelWidget.style.overflow = "hidden";
      labelWidget.style.textOverflow = "ellipsis";
      labelWidget.style.whiteSpace = "nowrap";
      // Only the active tab speaks in "selected"; the others keep the label
      // in the DOM for the switch to reveal.
      if (labelMode === "selected" && !isActive) labelWidget.style.display = "none";
      btn.appendChild(labelWidget);
    }

    buttons.push({
      btn,
      route: itemRoute,
      actionOnly,
      icon,
      // Store the label widget reference so updateColorsFromRouter can update
      // it without querying the DOM.
      labelWidget,
    });
    container.appendChild(btn);
  });

  // Subscribe to router changes once all buttons are built.
  if (useRouter) {
    unsubscribe = subscribe(() => {
      updateColorsFromRouter();
    });
    // Apply initial highlighting based on the current route.
    updateColorsFromRouter();
    isRouterSynced = true;
  }

  // ========== PUBLIC API ==========

  /**
   * Programmatically activate a tab by index.
   * In router mode, navigates to the tab's route. In standalone mode, updates
   * the active index and calls `onPress` if provided.
   *
   * @param {number} index - Zero-based tab index.
   */
  container.setActiveIndex = (index) => {
    if (!useRouter) {
      if (index >= 0 && index < items.length && activeIndex !== index) {
        activeIndex = index;
        updateActive(index);
        if (items[index].onPress) items[index].onPress();
      }
    } else {
      const item = items[index];
      if (!item) return;
      // Programmatic activation of an action tab must behave like a tap.
      if (item.route === null) {
        if (item.onPress) item.onPress();
        return;
      }
      const route = item.route || `/${item.label?.toLowerCase()}`;
      if (route) goTo(route);
    }
  };

  /**
   * Returns the currently active tab index.
   *
   * @returns {number}
   */
  container.getActiveIndex = () => activeIndex;

  /**
   * Returns the current router path (router mode only).
   *
   * @returns {string|null}
   */
  container.getCurrentRoute = () => {
    if (!useRouter) return null;
    return getCurrentPath();
  };

  // Cleanup: release the router subscription on EITHER teardown path. `_cleanup`
  // is only run by runApp's teardownTree / Scaffold; the lifecycle observer that
  // fires on a plain DOM disconnect never calls it, so without `onUnmount` the
  // router kept invoking `updateColorsFromRouter()` (and `onTabChange`) on a
  // detached bar forever. The disposer is idempotent because both paths can run.
  let unsubscribed = false;
  const dispose = () => {
    if (unsubscribed) return;
    unsubscribed = true;
    if (unsubscribe) unsubscribe();
  };
  container.onUnmount(dispose);

  const originalCleanup = container._cleanup;
  container._cleanup = () => {
    dispose();
    if (originalCleanup) originalCleanup();
  };

  // Floating center tab: the middle item rides above the bar on its own
  // accent plate, the way the reference's "Floating Button" theme does.
  if (barTheme === "floating" && buttons.length % 2 === 1) {
    const middle = buttons[Math.floor(buttons.length / 2)]?.btn;
    if (middle) {
      middle.style.transform = "translateY(-14px)";
      const icon = middle.querySelector(".material-icons");
      if (icon) {
        icon.style.background = colors.primary;
        icon.style.color = colors.onPrimary;
        icon.style.borderRadius = toREM(999);
        icon.style.padding = toREM(10);
        icon.style.transition = "transform 220ms cubic-bezier(.22, 1, .36, 1)";
      }
    }
  }

  return container;
};

export default BottomBar;
