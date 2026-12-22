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

const ITEM_KEYS = ["items", "selectedIndex", "extended", "labelType"];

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
    ...rest,
  });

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
      borderRadius: 8,
      cursor: disabled ? "not-allowed" : "pointer",
      backgroundColor: active ? activeBgColor : "transparent",
      transition: "background-color 160ms ease, color 160ms ease",
      disabled: disabled || undefined,
      onPress: disabled ? undefined : () => onSelect?. (index, item),
      // Compact keeps the label off screen but not out of the accessibility tree.
      ...(showLabel ? {} : { "aria-label": String(item.label ?? item.icon ?? "") }),
      ...(active ? { "aria-current": "page" } : {}),
      child: children,
    });
  };

  const paint = () => {
    root.replaceChildren();
    if (header) root.appendChild(header);
    current.items.forEach((item, index) => root.appendChild(itemElement(item, index)));
    if (footer) {
      root.appendChild(
        WidgetFactory({
          tag: "div",
          marginTop: "auto",
          paddingTop: 12,
          child: footer,
        }),
      );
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
    if (next.extended !== undefined && width === undefined) {
      root.style.width = toREM(current.extended ? 232 : 72);
    }
    paint();
  });

  return root;
};

export default NavigationRail;
