/**
 * @file NavigationRail.js
 * @description A vertical navigation bar: one destination per item, an active
 * pill, optional badges, and a compact mode that keeps only the icons. It is
 * the side rail a dashboard wears, and the header/footer slots are where the
 * brand and the account card go.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { PILL } from "../tools/index.js";
import { SHADOW_LEVELS } from "../tools/shadow.js";

const ITEM_KEYS = [
  "items", "selectedIndex", "extended", "labelType", "indicatorShape",
  "groupAlignment", "scrollable", "minWidth", "minExtendedWidth", "elevation",
  "useIndicator",
];

/**
 * A vertical navigation rail.
 *
 * @param {Object} [props]
 * @param {Array<{icon: string, label: string, badge?: number|string, disabled?: boolean}>} [props.items=[]]
 *   One destination per entry.
 * @param {number} [props.selectedIndex=0] - The active destination (controlled:
 *   the rail paints what you pass, and `onSelect` is how it changes).
 * @param {function(number, object): void} [props.onSelect] - Called with the
 *   index and the item when a destination is pressed.
 * @param {boolean} [props.extended=true] - Shows the labels beside the icons;
 *   `false` is the compact icon rail.
 * @param {"all"|"selected"|"none"} [props.labelType="all"] - Which destinations
 *   show their words in extended mode: every one, only the active one, or none.
 * @param {"rounded"|"pill"|"circle"} [props.indicatorShape="rounded"] - Shape of
 *   the active pill.
 * @param {number} [props.groupAlignment=-1] - Where the destinations sit in the
 *   free space: -1 top, 0 centre, 1 bottom (values in between weigh the space).
 * @param {string} [props.label="Pages"] - Accessible name of the navigation.
 * @param {number|string} [props.width] - Rail width; defaults to 232 extended,
 *   72 compact.
 * @param {HTMLElement|null} [props.header=null] - Content above the items (a brand).
 * @param {HTMLElement|null} [props.footer=null] - Content below the items (an account card).
 * @param {import('../index.d.ts').Color} [props.color] - Inactive item color.
 * @param {import('../index.d.ts').Color} [props.activeColor] - Active item color.
 * @param {import('../index.d.ts').Color} [props.activeBgColor] - Active pill color.
 * @returns {HTMLElement}
 */
export const NavigationRail = (props = {}) => {
  const {
    items = [],
    selectedIndex = 0,
    onSelect,
    extended = true,
    labelType = "all",
    indicatorShape = "rounded",
    groupAlignment = -1,
    // Layout knobs: a scrolling rail, width floors and depth.
    scrollable = false,
    // Whether the active destination wears its pill.
    useIndicator = true,
    minWidth,
    minExtendedWidth,
    elevation = 0,
    label = "Pages",
    width,
    header = null,
    footer = null,
    color = colors.textSecondary,
    activeColor = colors.primary,
    activeBgColor = colors.primaryBg,
    ...rest
  } = props;

  let current = {
    items: Array.isArray(items) ? items : [],
    selectedIndex: Number(selectedIndex) || 0,
    extended: Boolean(extended),
    labelType: ["all", "selected", "none"].includes(labelType) ? labelType : "all",
    indicatorShape: ["rounded", "pill", "circle"].includes(indicatorShape)
      ? indicatorShape
      : "rounded",
    groupAlignment: Number.isFinite(Number(groupAlignment)) ? Number(groupAlignment) : -1,
    scrollable: Boolean(scrollable),
    useIndicator: useIndicator !== false,
    minWidth,
    minExtendedWidth,
    elevation: Number(elevation) || 0,
  };

  /** The width floor for the current mode: the extended one only while extended. */
  const floorWidth = () =>
    current.extended ? (current.minExtendedWidth ?? current.minWidth) : current.minWidth;

  /** The active pill's corner for the chosen shape. */
  const indicatorRadius = () => {
    if (current.indicatorShape === "circle") return "50%";
    if (current.indicatorShape === "pill") return PILL;
    return 8;
  };

  const root = WidgetFactory({
    tag: "nav",
    widgetName: "NavigationRail",
    role: "navigation",
    "aria-label": String(label),
    display: "flex",
    flexDirection: "column",
    gap: 4,
    padding: 12,
    flexShrink: 0,
    boxSizing: "border-box",
    width: width ?? (current.extended ? 232 : 72),
    minWidth: floorWidth(),
    boxShadow: SHADOW_LEVELS[current.elevation] || undefined,
    ...rest,
  });

  // Marker read by CollapsibleSideBar when this rail is its content: it
  // compacts the destinations while the sidebar is a rail and restores them
  // when it expands.
  root.setAttribute("data-fb-navigation-rail", "");

  const itemElement = (item, index) => {
    const active = index === current.selectedIndex;
    const disabled = item.disabled === true;
    const ink = disabled ? colors.textSecondary : active ? activeColor : color;
    // Extended is the room; labelType decides who uses it. A destination with
    // no visible words keeps its accessible name.
    const showLabel =
      current.extended &&
      (current.labelType === "all" || (current.labelType === "selected" && active));
    const children = [
      WidgetFactory({
        tag: "span",
        display: "inline-flex",
        flexShrink: 0,
        child: item.icon
          ? WidgetFactory({
              tag: "span",
              className: "material-icons",
              text: String(item.icon),
              fontSize: toREM(20),
              lineHeight: 1,
              color: ink,
            })
          : null,
      }),
    ];
    if (showLabel) {
      children.push(
        WidgetFactory({
          tag: "span",
          flex: 1,
          minWidth: 0,
          text: String(item.label ?? ""),
          fontSize: toREM(13.5),
          fontWeight: active ? "700" : "500",
          color: ink,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }),
      );
    }
    if (item.badge !== undefined && item.badge !== null) {
      children.push(
        WidgetFactory({
          tag: "span",
          flexShrink: 0,
          text: String(item.badge),
          fontSize: toREM(10.5),
          fontWeight: "700",
          padding: `${toREM(1)} ${toREM(6)}`,
          borderRadius: toREM(9),
          backgroundColor: active ? activeColor : colors.primaryBg,
          color: active ? colors.onPrimary : colors.primary,
        }),
      );
    }

    return WidgetFactory({
      tag: "button",
      type: "button",
      display: "flex",
      alignItems: "center",
      justifyContent: current.extended ? "flex-start" : "center",
      gap: 8,
      width: "100%",
      padding: current.extended ? "9px 12px" : "12px",
      border: "none",
      borderRadius: indicatorRadius(),
      cursor: disabled ? "not-allowed" : "pointer",
      backgroundColor: active && current.useIndicator ? activeBgColor : "transparent",
      transition: "background-color 160ms ease, color 160ms ease",
      disabled: disabled || undefined,
      onPress: disabled ? undefined : () => onSelect?. (index, item),
      // Compact keeps the label off screen but not out of the accessibility tree.
      ...(showLabel ? {} : { "aria-label": String(item.label ?? item.icon ?? "") }),
      ...(active ? { "aria-current": "page" } : {}),
      child: children,
    });
  };

  // The destinations live in their own column so `groupAlignment` can weigh the
  // free space above and below them; header/footer stay outside.
  const group = WidgetFactory({
    tag: "div",
    display: "flex",
    flexDirection: "column",
    gap: 4,
    width: "100%",
    flex: 1,
    minHeight: 0,
  });
  group.setAttribute("data-fb-rail-group", "");
  const spacerTop = WidgetFactory({ tag: "div", flexShrink: 0 });
  const spacerBottom = WidgetFactory({ tag: "div", flexShrink: 0 });

  /** Distributes the free space around the destinations (-1 top … 1 bottom). */
  const applyGroupAlignment = () => {
    const n = Math.max(-1, Math.min(1, current.groupAlignment));
    spacerTop.style.flexGrow = String(1 + n);
    spacerBottom.style.flexGrow = String(1 - n);
  };

  const paint = () => {
    root.setAttribute("data-fb-extended", String(current.extended));
    root.replaceChildren();
    if (header) root.appendChild(header);
    group.style.overflowY = current.scrollable ? "auto" : "";
    applyGroupAlignment();
    group.replaceChildren(
      spacerTop,
      ...current.items.map((item, index) => itemElement(item, index)),
      spacerBottom,
    );
    root.appendChild(group);
    if (footer) {
      const footerWrap = WidgetFactory({
        tag: "div",
        paddingTop: 12,
        child: footer,
      });
      footerWrap.setAttribute("data-fb-rail-footer", "");
      root.appendChild(footerWrap);
    }
  };
  paint();

  composeUpdate(root, ITEM_KEYS, (next) => {
    if (next.items !== undefined) current.items = Array.isArray(next.items) ? next.items : [];
    if (next.selectedIndex !== undefined) current.selectedIndex = Number(next.selectedIndex) || 0;
    if (next.extended !== undefined) current.extended = Boolean(next.extended);
    if (next.labelType !== undefined) {
      current.labelType = ["all", "selected", "none"].includes(next.labelType)
        ? next.labelType
        : "all";
    }
    if (next.indicatorShape !== undefined) {
      current.indicatorShape = ["rounded", "pill", "circle"].includes(next.indicatorShape)
        ? next.indicatorShape
        : "rounded";
    }
    if (next.groupAlignment !== undefined) {
      current.groupAlignment = Number.isFinite(Number(next.groupAlignment))
        ? Number(next.groupAlignment)
        : -1;
    }
    if (next.scrollable !== undefined) current.scrollable = Boolean(next.scrollable);
    if (next.useIndicator !== undefined) current.useIndicator = next.useIndicator !== false;
    if (next.minWidth !== undefined) current.minWidth = next.minWidth;
    if (next.minExtendedWidth !== undefined) current.minExtendedWidth = next.minExtendedWidth;
    if (next.elevation !== undefined) {
      current.elevation = Number(next.elevation) || 0;
      root.style.boxShadow = SHADOW_LEVELS[current.elevation] || "none";
    }
    if (next.minWidth !== undefined || next.minExtendedWidth !== undefined || next.extended !== undefined) {
      const floor = floorWidth();
      root.style.minWidth = floor === undefined || floor === null ? "" : toREM(floor);
    }
    if (next.extended !== undefined && width === undefined) {
      root.style.width = toREM(current.extended ? 232 : 72);
    }
    paint();
  });

  return root;
};

export default NavigationRail;
