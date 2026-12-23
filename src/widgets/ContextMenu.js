/**
 * @file ContextMenu.js
 * @description The menu a right click opens: a floating panel of actions,
 * anchored at the pointer and dismissed by choosing, Escape or a click outside.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Icon } from "./Icon.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";
import { SHADOW_LEVELS } from "../tools/shadow.js";
import { trapFocus } from "../utils/focusScope.js";
import { registerPortal } from "../core/portals.js";

/** Space kept between the panel and the viewport edge. */
const MARGIN = 8;

/**
 * Wraps content in a right-click (or long-press) menu.
 *
 * The panel is a portal in `document.body`, so it can escape any overflow; it
 * is registered with the app portals so a rebuild disposes of it, and it is
 * clamped inside the viewport after being measured. Items are real buttons:
 * the first one takes focus, Escape closes, and a click outside dismisses.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - The area that opens the menu.
 * @param {Array<{ label: string, icon?: string, onPress?: Function, disabled?: boolean, danger?: boolean }>} [props.items=[]]
 * @param {number} [props.width=200] - Minimum panel width, in framework units.
 * @returns {HTMLElement} The root, with `open(x, y)` and `close()`.
 */
export const ContextMenu = (props = {}) => {
  const { child, items = [], width = 200, ...rest } = props;

  const list = (Array.isArray(items) ? items : [items]).filter(Boolean);
  let panel = null;
  let unregister = null;
  let releaseFocus = null;

  const onOutside = (event) => {
    if (panel && !panel.contains(event.target)) close();
  };
  const onKey = (event) => {
    if (event.key === "Escape") close();
  };

  const close = () => {
    if (!panel) return;
    if (releaseFocus) {
      releaseFocus();
      releaseFocus = null;
    }
    unregister?.();
    unregister = null;
    document.removeEventListener("pointerdown", onOutside, true);
    document.removeEventListener("keydown", onKey, true);
    const leaving = panel;
    panel = null;
    leaving.remove();
  };

  const open = (x, y) => {
    close();
    if (!list.length) return;

    panel = WidgetFactory({
      tag: "div",
      "data-fb-context-menu": "",
      position: "fixed",
      left: 0,
      top: 0,
      zIndex: 9999,
      minWidth: width,
      padding: 4,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.border,
      shadow: SHADOW_LEVELS[3],
      display: "flex",
      flexDirection: "column",
      gap: 4,
    });

    list.forEach((item) => {
      const ink = item.danger ? colors.dangerStrong : colors.text;
      panel.appendChild(
        WidgetFactory({
          tag: "button",
          type: "button",
          width: "100%",
          height: 40,
          padding: "0 12px",
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-start",
          gap: 8,
          border: "none",
          borderRadius: 8,
          backgroundColor: "transparent",
          color: ink,
          fontSize: 14,
          fontFamily: "inherit",
          textAlign: "left",
          cursor: item.disabled ? "not-allowed" : "pointer",
          opacity: item.disabled ? 0.5 : 1,
          disabled: Boolean(item.disabled),
          onPress: () => {
            if (item.disabled) return;
            close();
            if (typeof item.onPress === "function") item.onPress();
          },
          children: [
            item.icon ? Icon({ name: item.icon, size: 18, color: ink }) : null,
            Text({ text: item.label, size: 14, color: ink }),
          ].filter(Boolean),
        }),
      );
    });

    document.body.appendChild(panel);
    unregister = registerPortal(panel);

    // Measured after insertion: the panel has a size only once it is laid out.
    const rect = panel.getBoundingClientRect();
    panel.style.left = `${Math.max(MARGIN, Math.min(x, window.innerWidth - rect.width - MARGIN))}px`;
    panel.style.top = `${Math.max(MARGIN, Math.min(y, window.innerHeight - rect.height - MARGIN))}px`;

    document.addEventListener("pointerdown", onOutside, true);
    document.addEventListener("keydown", onKey, true);
    // The panel takes the keyboard, so it gives it back: one scope, shared.
    releaseFocus = trapFocus(panel);
    panel.querySelector("button")?.focus();
    // Arrow/Home/End move inside the open menu; the trap keeps focus inside.
    panel.addEventListener("keydown", (event) => {
      const buttons = [...panel.querySelectorAll("button")];
      if (!buttons.length) return;
      const current = buttons.indexOf(document.activeElement);
      let next = current;
      if (event.key === "ArrowDown") next = (current + 1) % buttons.length;
      else if (event.key === "ArrowUp") next = (current - 1 + buttons.length) % buttons.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      else return;
      event.preventDefault();
      buttons[next]?.focus();
    });
  };

  const root = WidgetFactory({
    tag: "div",
    widgetName: "ContextMenu",
    onRightClick: (event) => {
      event.preventDefault();
      open(event.clientX, event.clientY);
    },
    child,
    ...rest,
  });
  // The trigger is focusable and opens the menu with Shift+F10 / the
  // ContextMenu key, matching the platform's context-key convention.
  root.tabIndex = 0;
  root.setAttribute("role", "button");
  root.setAttribute("aria-haspopup", "menu");
  root.addEventListener("keydown", (event) => {
    if ((event.shiftKey && event.key === "F10") || event.key === "ContextMenu") {
      event.preventDefault();
      const r = root.getBoundingClientRect();
      open(r.left + r.width / 2, r.top + r.height / 2);
    }
  });

  root.open = open;
  root.close = close;
  // A panel left open when the widget goes away would keep its document
  // listeners and its body child.
  root.onUnmount(close);

  return root;
};

export default ContextMenu;
