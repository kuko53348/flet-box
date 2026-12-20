/**
 * @file Breadcrumb.js
 * @description The path back up a hierarchy: a nav of pressable ancestors and
 * the current page.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";

/**
 * Shortens a long trail: the first items, an ellipsis, the last ones.
 *
 * @param {Array<Object>} items
 * @param {number} maxItems - 0 keeps everything; below 3 there is no room to collapse.
 * @returns {Array<Object>} Items, with `{ ellipsis: true }` where the middle was cut.
 */
const collapse = (items, maxItems) => {
  const max = Math.floor(Number(maxItems) || 0);
  if (max < 3 || items.length <= max) return items;
  const head = Math.max(1, max - 3);
  const tail = Math.max(1, max - 1 - head);
  return [
    ...items.slice(0, head),
    { ellipsis: true },
    ...items.slice(items.length - tail),
  ];
};

/**
 * A breadcrumb trail.
 *
 * Every item but the last is a real button (keyboard included) when it has an
 * `onPress`; the last one is the current page, marked `aria-current="page"`.
 * A long trail folds its middle into an ellipsis instead of wrapping the row.
 *
 * @param {Object} [props]
 * @param {Array<{ label: string, onPress?: Function }>} [props.items=[]] - The trail, root first.
 * @param {string} [props.separator="chevron_right"] - Material icon between items.
 * @param {number} [props.maxItems=0] - Visible items before folding (0 = all).
 * @param {string} [props.ariaLabel="Ruta de navegación"] - Accessible name of the nav.
 * @returns {HTMLElement} The root nav.
 */
export const Breadcrumb = (props = {}) => {
  const {
    items = [],
    separator = "chevron_right",
    maxItems = 0,
    ariaLabel = "Ruta de navegación",
    ...rest
  } = props;

  const root = WidgetFactory({
    tag: "nav",
    widgetName: "Breadcrumb",
    "aria-label": ariaLabel,
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 4,
    ...rest,
  });

  const list = (Array.isArray(items) ? items : [items]).filter(Boolean);
  const shown = collapse(list, maxItems);

  shown.forEach((item, index) => {
    const last = index === shown.length - 1;
    if (index > 0) {
      root.appendChild(Icon({ name: separator, size: 16, color: colors.textSecondary }));
    }
    if (item.ellipsis) {
      root.appendChild(Text({ text: "…", size: 14, color: colors.textSecondary }));
      return;
    }
    if (last) {
      root.appendChild(
        Text({
          text: item.label,
          size: 14,
          weight: 500,
          color: colors.text,
          "aria-current": "page",
          display: "flex",
          alignItems: "center",
          height: 40,
        }),
      );
      return;
    }
    root.appendChild(
      WidgetFactory({
        tag: "button",
        type: "button",
        text: item.label,
        height: 40,
        minWidth: 40,
        padding: "0 8px",
        border: "none",
        backgroundColor: "transparent",
        color: colors.textSecondary,
        fontSize: 14,
        fontFamily: "inherit",
        cursor: "pointer",
        onPress: typeof item.onPress === "function" ? item.onPress : undefined,
      }),
    );
  });

  return root;
};

export default Breadcrumb;
