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
    const triggers = [];
    menus.forEach((entry) => {
      if (!entry || entry.label === undefined || entry.label === null) return;
      const menu = Menu({
        label: String(entry.label),
        triggerText: String(entry.label),
        items: Array.isArray(entry.items) ? entry.items : [],
        width: entry.width,
        align: entry.align,
        portal: entry.portal ?? true,
      });
      bar.appendChild(menu);
      const trigger = menu.querySelector('[role="menuitem"]');
      if (trigger) triggers.push(trigger);
    });

    // The menubar pattern: one Tab stop for the whole bar, arrows inside it,
    // ArrowDown opens the focused menu.
    triggers.forEach((trigger, index) => {
      trigger.tabIndex = index === 0 ? 0 : -1;
      trigger.addEventListener("keydown", (event) => {
        // ArrowDown is Menu's own (it opens and focuses the first item); only
        // the roving between triggers belongs to the bar.
        if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
        event.preventDefault();
        const step = event.key === "ArrowRight" ? 1 : -1;
        const nextIndex = (index + step + triggers.length) % triggers.length;
        triggers.forEach((node, position) => {
          node.tabIndex = position === nextIndex ? 0 : -1;
        });
        triggers[nextIndex].focus();
      });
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
