// navigations/CollapsibleSideBar.js
import { WidgetFactory } from "../widget-factory/index.js";
import { Container } from "../widgets/Container.js";
import { Icon } from "../widgets/Icon.js";
import { Row } from "../widgets/Row.js";
import { useState } from "../tools/useState.js";
import { colors } from "../utils/themes.js";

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
  ...rest
}) => {
  // Persist the expanded state so collapsing/expanding survives navigation.
  // A namespaced key is used when `id` is provided to allow multiple
  // independent sidebars on the same page.
  const [stateValue, setIsExpanded] = useState(
    id ? `collapsible-sidebar:${id}` : "collapsible-sidebar",
    expanded,
  );
  let expandedState = Boolean(stateValue.valueOf());

  /**
   * Paint the expanded/collapsed state onto the elements built below.
   *
   * The toggle has to do more than record the state: the width, the chevron
   * glyph and the content's interactivity are all written once at build time,
   * so without this the bar never moved.
   *
   * @param {boolean} isExpanded
   * @returns {void}
   */
  const paint = (isExpanded) => {
    container.style.width = toREM(isExpanded ? widthExpanded : widthCollapsed);
    chevron.textContent = isExpanded ? "chevron_left" : "chevron_right";
    // Expanded keeps the close chevron on the right; collapsed drops it, and
    // the app's own mark expands the rail again. The row keeps its height, so
    // the header does not jump.
    if (header) {
      toggleButton.style.display = isExpanded ? "flex" : "none";
      fullHeader.style.opacity = isExpanded ? "1" : "0";
      fullHeader.style.pointerEvents = isExpanded ? "auto" : "none";
      if (compactHeader) {
        compactHeader.style.opacity = isExpanded ? "0" : "1";
        compactHeader.style.pointerEvents = isExpanded ? "none" : "auto";
      }
    }
    const visible = isExpanded || keepContentWhenCollapsed;
    contentWrapper.style.opacity = visible ? "1" : "0";
    contentWrapper.style.pointerEvents = visible ? "auto" : "none";
    // Opacity alone leaves collapsed content on the Tab path: inert takes
    // it (and its focus) out of the tab order while collapsed. Content that
    // stays visible (an icon rail) stays reachable too.
    contentWrapper.inert = !visible;
  };

  /**
   * Toggle the sidebar between expanded and collapsed states.
   * Updates the persisted state, repaints the bar and fires the `onToggle`
   * callback.
   */
  const toggle = () => {
    const newState = !expandedState;
    expandedState = newState;
    setIsExpanded(newState);
    paint(newState);
    if (onToggle) onToggle(newState);
  };

  const currentWidth = expandedState ? widthExpanded : widthCollapsed;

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

  // Toggle button — always visible so the user can expand/collapse regardless
  // of the current state. The icon flips direction to reflect the state.
  const chevron = Icon({
    name: expandedState ? "chevron_left" : "chevron_right",
    size: iconSize,
    color: colors.textSecondary,
  });
  const toggleButton = Container({
    padding: 16,
    cursor: "pointer",
    onclick: toggle,
    child: chevron,
  });
  // Top row: with a header (logo, name) the header itself is the toggle, so
  // there is no second chevron to the right; collapsed, the logo is what stays
  // on screen to expand again. Without a header the chevron remains.
  // Both headers stay mounted, stacked, and cross-fade: swapping the nodes
  // made the name appear squeezed while the width animated.
  const fullHeader = header
    ? Container({
        position: "absolute",
        inset: "0",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
        opacity: expandedState ? "1" : "0",
        transition: "opacity 200ms ease",
        pointerEvents: expandedState ? "auto" : "none",
        children: [header],
      })
    : null;
  const compactHeader = collapsedHeader
    ? Container({
        position: "absolute",
        inset: "0",
        display: "flex",
        alignItems: "center",
        overflow: "hidden",
        opacity: expandedState ? "0" : "1",
        transition: "opacity 200ms ease",
        pointerEvents: expandedState ? "none" : "auto",
        children: [collapsedHeader],
      })
    : null;
  const headerSlot = header
    ? Container({ flex: 1, minWidth: 0, height: "100%", position: "relative", cursor: "pointer", onclick: toggle, children: [fullHeader, compactHeader].filter(Boolean) })
    : Container({ flex: 1 });
  // Fixed height: swapping the header for its compact version must not move it.
  const topRow = Row({ width: "100%", height: 56, alignItems: "center", children: [headerSlot, toggleButton] });
  container.appendChild(topRow);

  // Content wrapper — fades and becomes non-interactive when collapsed.
  // Opacity + pointer-events together ensure collapsed content cannot be
  // focused or clicked, even though the DOM nodes remain mounted.
  const contentWrapper = Container({
    flex: 1,
    width: "100%",
    opacity: expandedState ? 1 : 0,
    transition: "opacity 0.2s ease",
    pointerEvents: expandedState ? "auto" : "none",
    overflow: "auto",
    child: children,
  });
  container.appendChild(contentWrapper);
  contentWrapper.inert = !expandedState;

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

  return container;
};

export default CollapsibleSideBar;
