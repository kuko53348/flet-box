/**
 * @file Popover.js
 * @description An anchored floating panel: the trigger stays in the page, the
 * content opens beside it in a portal.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { SHADOW_LEVELS } from "../tools/shadow.js";
import { trapFocus } from "../utils/focusScope.js";
import { registerPortal } from "../core/portals.js";

/** Space kept between the panel and the viewport edge. */
const MARGIN = 8;
/** Space between the trigger and the panel. */
const GAP = 8;

/**
 * A popover anchored to its trigger.
 *
 * The panel is a portal in `document.body`, clamped inside the viewport after
 * being measured. It opens on a click of the trigger (or with `open: true`),
 * takes the keyboard through the shared focus scope (Escape closes and gives
 * it back), and closes on an outside press or a scroll/resize. `open()` and
 * `close()` are exposed, and `onOpenChange` reports every move.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - The trigger; make it focusable (a Button) for the keyboard.
 * @param {HTMLElement} [props.content] - What the panel shows.
 * @param {"top"|"bottom"|"left"|"right"} [props.placement="bottom"] - Side of the trigger.
 * @param {number|string} [props.width] - Panel width; it grows with the content when omitted.
 * @param {boolean} [props.open=false] - Start open.
 * @param {(open: boolean) => void} [props.onOpenChange] - Called after every open/close.
 * @returns {HTMLElement} The root, with `open()`, `close()` and `toggle()`.
 */
export const Popover = (props = {}) => {
  const {
    child,
    content,
    placement = "bottom",
    width,
    open = false,
    onOpenChange,
    ...rest
  } = props;

  let panel = null;
  let unregister = null;
  let releaseFocus = null;

  const onOutside = (event) => {
    if (panel && !panel.contains(event.target)) close();
  };
  const onKey = (event) => {
    if (event.key === "Escape") close();
  };
  const onViewport = () => close();

  const place = () => {
    const anchor = root.getBoundingClientRect();
    const rect = panel.getBoundingClientRect();
    let left = anchor.left;
    let top = anchor.bottom + GAP;
    if (placement === "top") {
      top = anchor.top - rect.height - GAP;
    } else if (placement === "left") {
      left = anchor.left - rect.width - GAP;
      top = anchor.top;
    } else if (placement === "right") {
      left = anchor.right + GAP;
      top = anchor.top;
    }
    panel.style.left = `${Math.max(MARGIN, Math.min(left, window.innerWidth - rect.width - MARGIN))}px`;
    panel.style.top = `${Math.max(MARGIN, Math.min(top, window.innerHeight - rect.height - MARGIN))}px`;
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
    window.removeEventListener("scroll", onViewport, true);
    window.removeEventListener("resize", onViewport);
    const leaving = panel;
    panel = null;
    leaving.remove();
    root.setAttribute("aria-expanded", "false");
    if (typeof onOpenChange === "function") onOpenChange(false);
  };

  const show = () => {
    if (panel || !content) return;
    panel = WidgetFactory({
      tag: "div",
      "data-fb-popover": "",
      role: "dialog",
      position: "fixed",
      left: 0,
      top: 0,
      zIndex: 9998,
      width,
      maxWidth: "calc(100vw - 16px)",
      padding: 12,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.border,
      shadow: SHADOW_LEVELS[3],
      child: content,
    });
    document.body.appendChild(panel);
    unregister = registerPortal(panel);
    place();
    document.addEventListener("pointerdown", onOutside, true);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", onViewport, true);
    window.addEventListener("resize", onViewport);
    releaseFocus = trapFocus(panel);
    panel.setAttribute("tabindex", "-1");
    panel.focus();
    root.setAttribute("aria-expanded", "true");
    if (typeof onOpenChange === "function") onOpenChange(true);
  };

  const toggle = () => (panel ? close() : show());

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Popover",
    display: "inline-block",
    "aria-haspopup": "dialog",
    "aria-expanded": String(Boolean(open)),
    child,
    ...rest,
  });

  const onClick = () => toggle();
  root.addEventListener("click", onClick);
  root.open = show;
  root.close = close;
  root.toggle = toggle;
  root.onUnmount(() => {
    root.removeEventListener("click", onClick);
    close();
  });

  if (open) show();

  return root;
};

export default Popover;
