// navigations/CollapsibleSideBar.js
import { WidgetFactory } from "../widget-factory/index.js";
import { Column } from "../widgets/Column.js";
import { Container } from "../widgets/Container.js";
import { Icon } from "../widgets/Icon.js";
import { Row } from "../widgets/Row.js";
import { Text } from "../widgets/Text.js";
import { useState } from "../tools/useState.js";
import { colors } from "../utils/themes.js";
import { getUiPref, subscribeUiPrefs } from "../utils/uiPrefs.js";

/**
 * @typedef {Object} CollapsibleSideBarProps
 * @property {HTMLElement} [children] - Content widget rendered inside the scrollable area.
 * @property {boolean} [expanded=true] - Initial expanded state.
 * @property {string} [id] - Stable identifier used to persist the expanded state across
 *   page navigations via `useState`. When omitted, all CollapsibleSideBar instances
 *   share the same state key, so provide an id when using multiple sidebars.
 * @property {number} [widthExpanded=260] - Width in pixels when fully expanded.
 * @property {number} [widthCollapsed=60] - Width in pixels when collapsed (icon-only).
 * @property {number} [iconSize=24] - Size of the collapse/expand toggle icon.
 * @property {Function} [onToggle] - Callback fired with the new `expanded` boolean after each toggle.
 * @property {string} [bgColor] - Background color of the sidebar.
 * @property {string} [borderRight] - CSS border value applied to the right edge.
 */

/**
 * CollapsibleSideBar is a vertically scrollable side panel that can be
 * toggled between an expanded state (showing full content) and a collapsed
 * state (icon-only, narrow strip).
 *
 * The expanded state is persisted via `useState` so it survives page
 * navigations within a session. Provide a unique `id` when rendering
 * multiple instances to avoid state collisions.
 *
 * The toggle button renders a `chevron_left` icon when expanded and
 * `chevron_right` when collapsed. The content area fades out when collapsed
 * and has `pointer-events: none` applied, preventing accidental interaction
 * with hidden content.
 *
 * Width transitions are driven by CSS `transition: width 0.3s ease` for a
 * smooth animation without JavaScript timers.
 *
 * @param {CollapsibleSideBarProps} props
 * @returns {HTMLElement} The sidebar container element, augmented with:
 *   - `updateWidth(w: number|string)` — resize the sidebar programmatically.
 */
import { toREM } from "../utils/units.js";

export const CollapsibleSideBar = ({
  children,
  expanded = true,
  id,
  widthExpanded = 260,
  widthCollapsed = 60,
  // The middle step: when it is a width, the toggle cycles rail → medium →
  // expanded. Without it the sidebar keeps its two states.
  widthMedium,
  iconSize = 24,
  onToggle,
  bgColor = colors.surface,
  borderRight = `1px solid ${colors.border}`,
  // Brand/content that shares the top row with the collapse toggle, and the
  // compact version shown while collapsed (usually just the icon).
  header = null,
  collapsedHeader = null,
  // When the content adapts to the narrow width (an icon rail), it stays
  // visible and usable while collapsed instead of fading out.
  keepContentWhenCollapsed = false,
  // The pin: `true` keeps the sidebar expanded, `false` keeps it as the icon
  // rail, and `undefined` leaves the choice to its own toggle (persisted).
  // A Settings screen owns the value and passes it back here.
  pinned,
  onPinChange,
  onExpansionChange,
  // The rail's content as floating groups: each entry is an item, a list of
  // items, or `{ items, label?, position? }`. Expanded, the same groups are
  // full-width sections (the label shows); collapsed, each group is its own
  // rounded pill. `children` is ignored while groups are given.
  railGroups = null,
  // Where the rail (and the expanded panel) sits vertically in the sidebar.
  railPosition = "center",
  railGap = 12,
  // The floating pill's own fill while collapsed (defaults to bgColor).
  railBgColor,
  ...rest
}) => {
  // Persist the expansion so it survives navigation. A namespaced key is used
  // when `id` is provided to allow multiple independent sidebars on one page.
  // The stored value is the level's name; the old boolean is still read.
  const [stateValue, setExpansionState] = useState(
    id ? `collapsible-sidebar:${id}` : "collapsible-sidebar",
    expanded ? "expanded" : "rail",
  );
  const storedLevel = () => {
    const value = stateValue.valueOf();
    if (value === "medium" || value === "expanded" || value === "rail") return value;
    return value === true ? "expanded" : "rail";
  };
  // A pinned value from Settings wins over the persisted toggle state.
  let expansionLevel =
    pinned === true ? "expanded" : pinned === false ? "rail" : storedLevel();
  let currentRailPosition = railPosition;
  let currentRailBgColor = railBgColor || bgColor;
  let headerTimer = null;
  const railAnchor = { top: "flex-start", center: "center", bottom: "flex-end" };
  // The middle step exists only when the caller gives it a width.
  const hasMedium = Number(widthMedium) > 0;
  const levelWidth = (level) =>
    level === "expanded" ? widthExpanded : level === "medium" ? widthMedium : widthCollapsed;

  /**
   * Paint one expansion level onto the elements built below.
   *
   * The toggle has to do more than record the state: the width, the chevron
   * glyph and the content's interactivity are all written once at build time,
   * so without this the bar never moved.
   *
   * @param {"rail"|"medium"|"expanded"} level
   * @returns {void}
   */
  const paint = (level) => {
    const isExpanded = level === "expanded";
    const isRail = level === "rail";
    // Through the prop pipeline, not `style.width` directly: `update()` later
    // re-applies every stored prop, and a direct width would be overwritten by
    // the construction-time one (the panel snapped back to its old size).
    container.update({ width: levelWidth(level) });
    chevron.textContent = isRail ? "chevron_right" : "chevron_left";
    // Expanded keeps the close chevron on the right; collapsed drops it, and
    // the app's own mark expands the rail again. The row keeps its height, so
    // the header does not jump.
    if (header) {
      // From the middle step up there is room for the name and the chevron;
      // the rail keeps only the mark.
      const showName = level !== "rail";
      toggleButton.style.display = showName ? "flex" : "none";
      // Collapsing hides the name at once; expanding waits for the width to
      // finish, so the name appears already expanded instead of being
      // uncovered letter by letter.
      clearTimeout(headerTimer);
      if (showName) {
        headerTimer = setTimeout(() => headerSlot.replaceChildren(header), 320);
      } else {
        headerSlot.replaceChildren(collapsedHeader || header);
      }
    }
    const visible = !isRail || keepContentWhenCollapsed || rail !== null;
    contentWrapper.style.opacity = visible ? "1" : "0";
    contentWrapper.style.pointerEvents = visible ? "auto" : "none";
    // Opacity alone leaves collapsed content on the Tab path: inert takes
    // it (and its focus) out of the tab order while collapsed. Content that
    // stays visible (an icon rail) stays reachable too.
    contentWrapper.inert = !visible;

    // A NavigationRail used as content compacts itself while the sidebar is a
    // rail (icons only, footer hidden) and comes back when expanded, so its
    // own header/footer never clip at 70px.
    const navigationRail = contentWrapper.querySelector("[data-fb-navigation-rail]");
    if (navigationRail && typeof navigationRail.update === "function") {
      if (isRail) {
        if (navigationRail._fbCollapsiblePrevExtended === undefined) {
          navigationRail._fbCollapsiblePrevExtended =
            navigationRail.getAttribute("data-fb-extended") === "true";
        }
        if (navigationRail._fbCollapsiblePrevExtended) {
          navigationRail.update({ extended: false });
        }
      } else {
        if (navigationRail._fbCollapsiblePrevExtended === true) {
          navigationRail.update({ extended: true });
        }
        navigationRail._fbCollapsiblePrevExtended = undefined;
      }
      const railFooter = navigationRail.querySelector("[data-fb-rail-footer]");
      if (railFooter) railFooter.style.display = isRail ? "none" : "";
    }

    paintRail(level);
  };

  /**
   * Step the sidebar: rail → medium (when it has a width) → expanded → rail.
   * Updates the persisted state, repaints the bar and fires the callbacks.
   */
  const toggle = () => {
    // Two taps, not a carousel: one expands, the next contracts. The middle
    // width stays reachable through setExpansion() (a Settings preset, a drag).
    const next = expansionLevel === "rail" ? "expanded" : "rail";
    expansionLevel = next;
    setExpansionState(next);
    paint(next);
    if (onExpansionChange) onExpansionChange(next);
    // The pin is a two-state idea: the middle step is not "unpinned", so it
    // must not write `false` back and collapse the bar it just widened.
    if (next !== "medium" && onPinChange) onPinChange(next === "expanded");
    if (onToggle) onToggle(next === "expanded");
  };

  const currentWidth = levelWidth(expansionLevel);

  // Main sidebar container — fixed width with smooth CSS width transition.
  const container = WidgetFactory({
    tag: "div",
    id,
    width:
      toREM(currentWidth),
    height: "100%",
    display: "flex",
    flexDirection: "column",
    backgroundColor: bgColor,
    borderRight: borderRight,
    transition: "width 0.3s ease",
    overflow: "hidden",
    flexShrink: 0,
    ...rest,
  });

  // The nav theme chosen in Ajustes (uiPrefs, mirrored on `<body data-nav>`):
  // Glass frosts the panel, Rounded softens its corners. It repaints live and
  // survives the app's own `update({ bgColor })` because that method is
  // wrapped to reassert the theme afterwards.
  let lastBg = bgColor;
  let lastBorderRight = borderRight;
  const paintNavTheme = () => {
    const navTheme = getUiPref("nav");
    container.style.backgroundColor = lastBg;
    container.style.borderRight = lastBorderRight;
    container.style.backdropFilter = "";
    container.style.borderRadius = "";
    if (navTheme === "glass") {
      container.style.backgroundColor = colors.glass;
      container.style.backdropFilter = "blur(16px)";
      container.style.borderRight = `1px solid ${colors.glassBorder}`;
    } else if (navTheme === "rounded") {
      container.style.borderRadius = toREM(24);
    }
  };
  const baseUpdate = container.update;
  container.update = (newProps = {}) => {
    if (newProps.bgColor !== undefined) lastBg = newProps.bgColor;
    else if (newProps.backgroundColor !== undefined) lastBg = newProps.backgroundColor;
    if (newProps.borderRight !== undefined) lastBorderRight = newProps.borderRight;
    const result = baseUpdate(newProps);
    paintNavTheme();
    return result;
  };
  paintNavTheme();
  const offUiPrefs = subscribeUiPrefs((_, key) => {
    if (key === "nav") paintNavTheme();
  });
  container.onUnmount(offUiPrefs);

  // Toggle button — always visible so the user can expand/collapse regardless
  // of the current state. The icon flips direction to reflect the state.
  const chevron = Icon({
    name: expansionLevel === "rail" ? "chevron_right" : "chevron_left",
    size: iconSize,
    color: colors.textSecondary,
  });
  const toggleButton = Container({
    padding: 16,
    cursor: "pointer",
    child: chevron,
  });
  // Top row: with a header (logo, name) the header itself is the toggle, so
  // there is no second chevron to the right; collapsed, the logo is what stays
  // on screen to expand again. Without a header the chevron remains.
  // The row owns the one toggle handler: the inner pieces must not add a
  // second one, or a click on them would toggle twice and cancel itself.
  const headerSlot = header
    ? Container({ flex: 1, minWidth: 0, overflow: "hidden", cursor: "pointer", children: [header] })
    : Container({ flex: 1 });
  // Fixed height: swapping the header for its compact version must not move it.
  const topRow = Row({
    width: "100%",
    height: 56,
    alignItems: "center",
    cursor: "pointer",
    onPress: toggle,
    children: [headerSlot, toggleButton],
  });
  container.appendChild(topRow);

  // Content wrapper — fades and becomes non-interactive when collapsed.
  // Opacity + pointer-events together ensure collapsed content cannot be
  // focused or clicked, even though the DOM nodes remain mounted.
  const hasRail = Boolean(railGroups && railGroups.length);
  const contentVisibleAtStart = expansionLevel !== "rail" || keepContentWhenCollapsed || hasRail;
  const contentWrapper = Container({
    flex: 1,
    width: "100%",
    display: "flex",
    flexDirection: "column",
    opacity: contentVisibleAtStart ? 1 : 0,
    transition: "opacity 0.2s ease",
    pointerEvents: contentVisibleAtStart ? "auto" : "none",
    overflow: "auto",
  });
  container.appendChild(contentWrapper);

  // The rail: groups of items that adapt between floating icon pills
  // (collapsed) and full-width sections (expanded). Without groups the
  // content is the plain `children`, as it always was.
  let rail = null;
  const groupEntries = [];
  if (hasRail) {
    (Array.isArray(railGroups) ? railGroups : [railGroups]).forEach((raw) => {
      const group = Array.isArray(raw) ? { items: raw } : raw && raw.items ? raw : { items: [raw] };
      const items = (Array.isArray(group.items) ? group.items : [group.items]).filter(Boolean);
      if (!items.length) return;
      const label = group.label
        ? Text({
            text: String(group.label),
            size: 12,
            weight: "600",
            color: colors.textSecondary,
            paddingLeft: 12,
            paddingBottom: 4,
            visible: expansionLevel !== "rail",
          })
        : null;
      const pill = expansionLevel !== "expanded";
      const el = Column({
        width: pill ? toREM(levelWidth(expansionLevel) - 16) : "100%",
        gap: 4,
        padding: pill ? 4 : 0,
        borderRadius: pill ? 24 : 0,
        bgColor: pill ? currentRailBgColor : "transparent",
        alignItems: pill ? "center" : "stretch",
        boxShadow: pill ? "0 10px 30px rgba(0, 0, 0, 0.10)" : "none",
        transition: "width 0.3s ease, border-radius 0.3s ease, padding 0.3s ease",
        children: [...(label ? [label] : []), ...items],
      });
      groupEntries.push({ el, label, position: group.position || "center" });
    });
    // One centered stack: nothing above or below it unless the caller asks
    // for another anchor.
    rail = Column({
      width: "100%",
      flex: 1,
      gap: railGap,
      padding: expansionLevel === "expanded" ? 12 : 8,
      justifyContent: railAnchor[currentRailPosition] || "center",
      children: groupEntries.map((entry) => entry.el),
    });
    contentWrapper.appendChild(rail);
  } else if (children) {
    // `children` may be one widget or a list (Scaffold documents both): a
    // list reaches appendChild as an array and throws.
    (Array.isArray(children) ? children : [children]).forEach((child) => {
      if (child) contentWrapper.appendChild(child);
    });
  }
  contentWrapper.inert = !contentVisibleAtStart;

  /**
   * Dress the groups for the current width: floating pills on the rail,
   * full-width sections when expanded.
   *
   * @param {"rail"|"medium"|"expanded"} level
   * @returns {void}
   */
  const paintRail = (level) => {
    if (!rail) return;
    const isExpanded = level === "expanded";
    rail.update({
      padding: isExpanded ? 12 : 8,
      justifyContent: railAnchor[currentRailPosition] || "center",
    });
    groupEntries.forEach(({ el, label, position }, index) => {
      // Centered, the groups spread: the last top group hugs the top and the
      // first bottom group hugs the bottom, exactly like the reference rail.
      // Anchored elsewhere the stack is packed and railPosition decides.
      const spread = currentRailPosition === "center";
      const lastTop = groupEntries.reduce((last, entry, i) => (entry.position === "top" ? i : last), -1);
      const firstBottom = groupEntries.findIndex((entry) => entry.position === "bottom");
      el.update({
        width: isExpanded ? "100%" : toREM(levelWidth(level) - 16),
        padding: isExpanded ? 0 : 4,
        borderRadius: isExpanded ? 0 : 24,
        bgColor: isExpanded ? "transparent" : currentRailBgColor,
        alignItems: isExpanded ? "stretch" : "center",
        boxShadow: isExpanded ? "none" : "0 10px 30px rgba(0, 0, 0, 0.10)",
        marginTop: spread && position === "bottom" && index === firstBottom ? "auto" : 0,
        marginBottom: spread && position === "top" && index === lastTop ? "auto" : 0,
      });
      if (label) label.update({ visible: level !== "rail" });
    });
  };

  /**
   * Resize the sidebar to a new width without triggering a toggle.
   * Useful when the parent layout needs to adjust sidebar proportions
   * dynamically (e.g. responsive breakpoint changes).
   *
   * @param {number|string} newWidth - New width (number = pixels, string = CSS value).
   */
  container.updateWidth = (newWidth) => {
    container.style.width =
      toREM(newWidth);
  };

  /** Pin (expanded) or unpin (icon rail) the sidebar from outside. */
  container.setPinned = (value) => {
    const next = value ? "expanded" : "rail";
    expansionLevel = next;
    setExpansionState(next);
    paint(next);
  };

  /** Jump straight to a level: "rail", "medium" or "expanded". */
  container.setExpansion = (level) => {
    const next = level === "medium" && !hasMedium ? "rail" : level === "expanded" || level === "medium" ? level : "rail";
    expansionLevel = next;
    setExpansionState(next);
    paint(next);
  };

  /** Move the rail and the expanded panel to another vertical anchor. */
  container.setRailPosition = (position) => {
    currentRailPosition = position || "center";
    paint(expansionLevel);
  };

  /** Repaint the floating pill without rebuilding the sidebar. */
  container.setRailBgColor = (color) => {
    if (!color) return;
    currentRailBgColor = color;
    paint(expansionLevel);
  };

  container.toggle = toggle;
  container.getExpansion = () => expansionLevel;
  container.isPinned = () => expansionLevel === "expanded";
  // Marker: a Scaffold that receives this widget as its left nav must not
  // wrap it in a second CollapsibleSideBar.
  container._fbCollapsibleSideBar = true;

  // One paint at build time: the rail starts compact (header mark, pill
  // groups) instead of showing the expanded dressing until the first click.
  paint(expansionLevel);

  return container;
};

export default CollapsibleSideBar;
