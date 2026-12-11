/**
 * @file DroppBox.js
 * @description Drop target for drag-and-drop, highlights while dragging over.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";

import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const DroppBox = (props = {}) => {
  let {
    child,
    onDrop,
    onDragEnter,
    onDragLeave,
    onDragOver,
    acceptGroups = ["default"],
    // Optional payload predicate: (data, dragData) => boolean. A zone that
    // only takes one kind of payload (a chrome band that only fits its own
    // bar) declines the rest here — no highlight, no drop — instead of
    // accepting the drag and sorting it out in onDrop.
    accept = null,
    disabled = false,

    // Normal styles
    bgColor = colors.surface,
    borderRadius = 16,
    borderWidth = 2,
    borderStyle = "solid",
    borderColor = colors.border,
    shadow = "none",
    padding = 16,

    // Active styles (when dragging over)
    activeBgColor = `${colors.primary}20`,
    activeBorderColor = colors.primary,
    activeBorderWidth = 2,
    activeBorderStyle = "dashed",
    activeShadow = `0 4px 12px ${colors.primary}40`,

    // Valid/Invalid styles
    validBgColor = `${colors.success}20`,
    validBorderColor = colors.success,
    invalidBgColor = `${colors.danger}20`,
    invalidBorderColor = colors.danger,

    // Animation
    transitionDuration = "0.2s",
    transitionTiming = "ease",

    // Feedback
    showFeedback = true,

    // Nested drop zones: by default a drop is consumed by the innermost zone
    // instead of also reaching its parents. Set false for the old bubbling
    // behaviour when a parent intentionally handles the same payload.
    stopPropagation = true,

    ...rest
  } = props;

  let isActive = false;
  let isValidTarget = false;

  // ✅ FIXED: Use WidgetFactory correctly (without tag)
  const wrapper = WidgetFactory({
    tag: "div",
    widgetName: "DroppBox",
    // How a pointer or keyboard drag finds this zone under the finger: the
    // native drag events it speaks to the mouse never fire on touch.
    "data-fb-drop": "",
    position: "relative",
    transition: `all ${transitionDuration} ${transitionTiming}`,
    backgroundColor: bgColor,
    borderRadius:
      toREM(borderRadius),
    borderWidth: `${borderWidth}px`,
    borderStyle: borderStyle,
    borderColor: borderColor,
    boxShadow: shadow,
    padding: toREM(padding),
    ...rest,
  });

  // If there is a child, add it
  if (child) {
    if (child instanceof HTMLElement) {
      wrapper.appendChild(child);
    } else if (typeof child === "string") {
      const textNode = document.createTextNode(child);
      wrapper.appendChild(textNode);
    } else if (Array.isArray(child)) {
      child.forEach((item) => {
        if (item instanceof HTMLElement) wrapper.appendChild(item);
        else if (typeof item === "string") {
          wrapper.appendChild(document.createTextNode(item));
        }
      });
    }
  }

  const getDragData = () => {
    if (window.__dragData) {
      return window.__dragData;
    }
    return null;
  };

  const isValidDrag = (dragDataArg) => {
    const dragData = dragDataArg || getDragData();
    if (!dragData || !acceptGroups.includes(dragData.group)) return false;
    if (typeof accept === "function") {
      try {
        return Boolean(accept(dragData.data, dragData));
      } catch {
        return false;
      }
    }
    return true;
  };

  const consumeEvent = (e) => {
    if (stopPropagation && e && typeof e.stopPropagation === "function") {
      e.stopPropagation();
    }
  };

  const applyActiveStyles = () => {
    if (!showFeedback) return;

    isValidTarget = isValidDrag();

    if (isValidTarget) {
      wrapper.style.borderColor = validBorderColor;
      wrapper.style.backgroundColor = validBgColor;
      wrapper.style.borderStyle = activeBorderStyle;
    } else {
      wrapper.style.borderColor = invalidBorderColor;
      wrapper.style.backgroundColor = invalidBgColor;
      wrapper.style.borderStyle = activeBorderStyle;
    }

    wrapper.style.borderWidth = `${activeBorderWidth}px`;
    if (activeShadow) wrapper.style.boxShadow = activeShadow;
  };

  const removeActiveStyles = () => {
    wrapper.style.borderColor = borderColor;
    wrapper.style.borderWidth = `${borderWidth}px`;
    wrapper.style.borderStyle = borderStyle;
    wrapper.style.backgroundColor = bgColor;
    wrapper.style.boxShadow = shadow;
    isValidTarget = false;
  };

  wrapper.addEventListener("dragover", (e) => {
    if (disabled) return;
    consumeEvent(e);
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
    if (onDragOver) onDragOver(e);
  });

  wrapper.addEventListener("dragenter", (e) => {
    if (disabled) return;
    consumeEvent(e);
    e.preventDefault();

    if (isValidDrag() && !isActive) {
      isActive = true;
      applyActiveStyles();
      if (onDragEnter) onDragEnter(e);
    }
  });

  wrapper.addEventListener("dragleave", (e) => {
    if (disabled) return;
    e.preventDefault();

    // FIX [DROPBOX-1]: `dragleave` fires when the pointer moves onto a child
    // element inside the drop zone. `relatedTarget` is the element being entered
    // next; if it is still inside this wrapper the drag hasn't really left.
    if (wrapper.contains(e.relatedTarget)) return;

    if (isActive) {
      consumeEvent(e);
      isActive = false;
      removeActiveStyles();
      if (onDragLeave) onDragLeave(e);
    }
  });

  // The touch and keyboard paths cannot fire HTML5 drag events, so they speak
  // the same protocol through one custom event family: DroppBox keeps a single
  // drop path, whether the payload came from a mouse or a finger.
  wrapper.addEventListener("fletbox:dragover", (e) => {
    if (disabled) return;
    const dragData = e.detail?.dragData;
    if (!isValidDrag(dragData)) return;
    if (!isActive) {
      isActive = true;
      applyActiveStyles();
    }
  });

  wrapper.addEventListener("fletbox:dragleave", () => {
    if (isActive) {
      isActive = false;
      removeActiveStyles();
    }
  });

  wrapper.addEventListener("fletbox:drop", (e) => {
    if (disabled) return;
    const dragData = e.detail?.dragData;
    if (!isValidDrag(dragData)) return;
    if (isActive) {
      isActive = false;
      removeActiveStyles();
    }
    if (onDrop) onDrop(dragData.data, dragData.group, e.detail?.event || e);
    window.__dragData = null;
  });

  wrapper.addEventListener("drop", (e) => {
    if (disabled) return;
    consumeEvent(e);
    e.preventDefault();

    const dragData = getDragData();

    if (isActive) {
      isActive = false;
      removeActiveStyles();
    }

    if (!isValidDrag(dragData)) {
      return;
    }

    if (onDrop) onDrop(dragData.data, dragData.group, e);

    window.__dragData = null;
  });

  // Disabled/groups/handlers are live state: update({disabled:true}) used to
  // set a junk attribute on the div while drops kept firing on the closure.
  composeUpdate(
    wrapper,
    [
      "disabled",
      "acceptGroups",
      "accept",
      "onDrop",
      "onDragEnter",
      "onDragLeave",
      "onDragOver",
      "showFeedback",
      "stopPropagation",
    ],
    (next) => {
      if (next.disabled !== undefined) disabled = Boolean(next.disabled);
      if (next.acceptGroups !== undefined) acceptGroups = next.acceptGroups;
      if (next.accept !== undefined) accept = next.accept;
      if (next.onDrop !== undefined) onDrop = next.onDrop;
      if (next.onDragEnter !== undefined) onDragEnter = next.onDragEnter;
      if (next.onDragLeave !== undefined) onDragLeave = next.onDragLeave;
      if (next.onDragOver !== undefined) onDragOver = next.onDragOver;
      if (next.showFeedback !== undefined) showFeedback = next.showFeedback;
      if (next.stopPropagation !== undefined) stopPropagation = next.stopPropagation;
    },
  );

  return wrapper;
};

export default DroppBox;
