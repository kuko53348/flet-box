/**
 * @file HoverCard.js
 * @description A rich preview shown while the pointer or focus rests on its trigger.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { SHADOW_LEVELS } from "../tools/shadow.js";
import { registerPortal } from "../core/portals.js";
import { composeUpdate } from "../utils/composeUpdate.js";

/** Space kept between the panel and the viewport edge. */
const MARGIN = 8;
/** Space between the trigger and the panel. */
const GAP = 8;

const toContentNode = (value) => {
  if (value === null || value === undefined) return null;
  if (value && value.nodeType) return value;
  const span = document.createElement("span");
  span.textContent = String(value);
  return span;
};

/**
 * A hover/focus card anchored to its trigger.
 *
 * Unlike Popover (click, modal focus trap), HoverCard opens while the pointer
 * rests on the trigger or the trigger receives focus, stays open while the
 * pointer is over the panel, and closes after a short delay when both are left.
 * The panel is a portal on document.body, clamped inside the viewport, and
 * closes with Escape. It is the rich preview pattern of user cards, link
 * previews and glossary terms.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - The trigger element.
 * @param {HTMLElement|string} [props.content] - What the panel shows.
 * @param {"top"|"bottom"|"left"|"right"} [props.placement="bottom"] - Side of the trigger.
 * @param {number|string} [props.width] - Panel width; it grows with the content when omitted.
 * @param {number} [props.openDelay=180] - Milliseconds of hover/focus before opening.
 * @param {number} [props.closeDelay=120] - Milliseconds after leaving before closing.
 * @param {boolean} [props.open=false] - Start open.
 * @param {(open: boolean) => void} [props.onOpenChange] - Called after every open/close.
 * @returns {HTMLElement} The root, with open(), close() and isOpen().
 */
export const HoverCard = (props = {}) => {
  const {
    child,
    content = null,
    placement = "bottom",
    width,
    openDelay = 180,
    closeDelay = 120,
    open = false,
    onOpenChange,
    ...rest
  } = props;

  let currentContent = content;
  let currentPlacement = placement;
  let currentWidth = width;
  let currentOpenDelay = Number(openDelay) >= 0 ? Number(openDelay) : 180;
  let currentCloseDelay = Number(closeDelay) >= 0 ? Number(closeDelay) : 120;
  let currentOnOpenChange = onOpenChange;
  let openTimer = null;
  let closeTimer = null;
  let panel = null;
  let unregister = null;

  const root = WidgetFactory({
    tag: "span",
    widgetName: "HoverCard",
    display: "inline-flex",
    alignItems: "center",
    "aria-haspopup": "dialog",
    "aria-expanded": String(Boolean(open)),
    child,
    ...rest,
  });

  const clearOpenTimer = () => {
    if (openTimer) {
      clearTimeout(openTimer);
      openTimer = null;
    }
  };
  const clearCloseTimer = () => {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  };

  const place = () => {
    if (!panel) return;
    const anchor = root.getBoundingClientRect();
    const rect = panel.getBoundingClientRect();
    let left = anchor.left;
    let top = anchor.bottom + GAP;
    if (currentPlacement === "top") {
      top = anchor.top - rect.height - GAP;
    } else if (currentPlacement === "left") {
      left = anchor.left - rect.width - GAP;
      top = anchor.top;
    } else if (currentPlacement === "right") {
      left = anchor.right + GAP;
      top = anchor.top;
    }
    panel.style.left = `${Math.max(MARGIN, Math.min(left, window.innerWidth - rect.width - MARGIN))}px`;
    panel.style.top = `${Math.max(MARGIN, Math.min(top, window.innerHeight - rect.height - MARGIN))}px`;
  };

  const onKey = (event) => {
    if (event.key !== "Escape") return;
    close();
    if (typeof root.focus === "function") root.focus();
  };

  const close = () => {
    if (!panel) return;
    clearOpenTimer();
    clearCloseTimer();
    document.removeEventListener("keydown", onKey, true);
    if (unregister) {
      unregister();
      unregister = null;
    }
    const leaving = panel;
    panel = null;
    leaving.remove();
    root.setAttribute("aria-expanded", "false");
    if (typeof currentOnOpenChange === "function") currentOnOpenChange(false);
  };

  const show = () => {
    if (panel || currentContent === null || currentContent === undefined) return;
    panel = WidgetFactory({
      tag: "div",
      role: "tooltip",
      position: "fixed",
      left: 0,
      top: 0,
      zIndex: 9998,
      width: currentWidth,
      maxWidth: "calc(100vw - 16px)",
      padding: 12,
      borderRadius: 12,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderStyle: "solid",
      borderColor: colors.border,
      shadow: SHADOW_LEVELS[3],
    });
    panel.setAttribute("data-fb-hover-card", "");
    const node = toContentNode(currentContent);
    if (node) panel.appendChild(node);
    document.body.appendChild(panel);
    unregister = registerPortal(panel);
    place();
    panel.addEventListener("mouseenter", clearCloseTimer);
    panel.addEventListener("mouseleave", scheduleClose);
    document.addEventListener("keydown", onKey, true);
    root.setAttribute("aria-expanded", "true");
    if (typeof currentOnOpenChange === "function") currentOnOpenChange(true);
  };

  const scheduleOpen = () => {
    if (panel) {
      clearCloseTimer();
      return;
    }
    clearOpenTimer();
    openTimer = setTimeout(() => {
      openTimer = null;
      show();
    }, currentOpenDelay);
  };

  const scheduleClose = () => {
    clearOpenTimer();
    clearCloseTimer();
    closeTimer = setTimeout(() => {
      closeTimer = null;
      close();
    }, currentCloseDelay);
  };

  root.addEventListener("mouseenter", scheduleOpen);
  root.addEventListener("mouseleave", scheduleClose);
  root.addEventListener("focusin", scheduleOpen);
  root.addEventListener("focusout", (event) => {
    const next = event.relatedTarget;
    if (next && (root.contains(next) || (panel && panel.contains(next)))) return;
    scheduleClose();
  });

  root.open = () => {
    clearOpenTimer();
    clearCloseTimer();
    show();
  };
  root.close = close;
  root.isOpen = () => Boolean(panel);

  composeUpdate(
    root,
    ["content", "placement", "width", "openDelay", "closeDelay", "onOpenChange", "open"],
    (next) => {
      if (next.content !== undefined) {
        currentContent = next.content;
        if (panel) {
          panel.replaceChildren();
          const node = toContentNode(currentContent);
          if (node) panel.appendChild(node);
          place();
        }
      }
      if (next.placement !== undefined) {
        currentPlacement = next.placement;
        if (panel) place();
      }
      if (next.width !== undefined) {
        currentWidth = next.width;
        if (panel && typeof panel.update === "function") panel.update({ width: currentWidth });
      }
      if (next.openDelay !== undefined) {
        currentOpenDelay = Number(next.openDelay) >= 0 ? Number(next.openDelay) : 180;
      }
      if (next.closeDelay !== undefined) {
        currentCloseDelay = Number(next.closeDelay) >= 0 ? Number(next.closeDelay) : 120;
      }
      if (next.onOpenChange !== undefined) currentOnOpenChange = next.onOpenChange;
      if (next.open !== undefined) {
        if (next.open) root.open();
        else root.close();
      }
    },
  );

  root.onUnmount(() => {
    clearOpenTimer();
    clearCloseTimer();
    close();
  });

  if (open) {
    openTimer = setTimeout(() => {
      openTimer = null;
      show();
    }, 0);
  }

  return root;
};

export default HoverCard;
