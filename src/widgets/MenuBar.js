/**
 * @file MenuBar.js
 * @description A horizontal bar of menus: one text trigger per menu, each
 * opening its own panel. It is the desktop menubar, built from Menu so the
 * panel logic lives in one place.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Menu } from "./Menu.js";

const BAR_KEYS = ["menus"];

/**
 * A row of menus.
 *
 * @param {Object} [props]
 * @param {Array<{label: string, items: Array, width?: number|string, align?: "start"|"end", portal?: boolean}>} [props.menus=[]]
 *   One entry per menu: its words, its items and the optional panel options.
 * @param {number} [props.gap=4] - Space between triggers.
 * @returns {HTMLElement} The menubar.
 */
export const MenuBar = (props = {}) => {
  let {
    menus = [],
    gap = 4,
    ...rest
  } = props;

  const bar = WidgetFactory({
    tag: "nav",
    widgetName: "MenuBar",
    role: "menubar",
    display: "flex",
    alignItems: "center",
    gap,
    ...rest,
  });

  const paint = () => {
    bar.replaceChildren();
    menus.forEach((entry) => {
      if (!entry || entry.label === undefined || entry.label === null) return;
      bar.appendChild(
        Menu({
          label: String(entry.label),
          triggerText: String(entry.label),
          items: Array.isArray(entry.items) ? entry.items : [],
          width: entry.width,
          align: entry.align,
          portal: entry.portal ?? true,
        }),
      );
    });
  };
  paint();

  composeUpdate(bar, BAR_KEYS, (next) => {
    if (next.menus !== undefined) menus = Array.isArray(next.menus) ? next.menus : [];
    paint();
  });

  return bar;
};

export default MenuBar;
