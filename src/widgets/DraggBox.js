/**
 * @file DraggBox.js
 * @description Draggable wrapper that exposes drag events for drag-and-drop.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { trapFocus } from "../utils/focusScope.js";
import { toREM } from "../utils/units.js";
import { composeUpdate } from "../utils/composeUpdate.js";

export const DraggBox = (props = {}) => {
  let {
    child,
    data,
    group = "default",
    disabled = false,
    onDragStart,
    onDragEnd,
    dragImage,
    // Touch/pen lift delay. The default long-press separates "hold to
    // look" from "drag", but a host that already disabled scrolling on
    // the item (touch-action: none) wants the drag on movement:
    // longPressMs={0} lifts as soon as the finger moves past the slop.
    longPressMs = 300,
    cloneOnDrag = true,
    opacity = 0.5,

    // Drag preview. Previously these were hard-coded (a scaled, coloured copy
    // of the widget), which forced builders to patch the framework just to get
    // a transparent, non-rotating ghost. Defaults keep the ghost neutral.
    dragTransform = "none",
    dragBackground = "transparent",
    dragOpacity = 0.8,
    dragBorderWidth = 2,
    dragBorderStyle = "dashed",
    dragBorderRadius = 8,
    dragOffsetX = 20,
    dragOffsetY = 20,

    // Color props for consistency
    dragOverlayColor = `${colors.primary}20`,
    dragBorderColor = colors.primary,

    ...rest
  } = props;

  if (!child) return null;

  const dragId = `drag-${Date.now()}-${Math.random()}`;
  let dragClone = null;

  const wrapper = WidgetFactory({
    tag: "div",
    widgetName: "DraggBox",
    display: "inline-block",
    cursor: disabled ? "default" : "grab",
    userSelect: "none",
    draggable: !disabled,
    // A drag is a pointer gesture, so the keyboard needs its own way in:
    // Space picks the widget up, the arrows walk the drop zones, Enter drops.
    tabIndex: disabled ? -1 : 0,
    "aria-roledescription": "draggable item",
    "aria-keyshortcuts": "Space ArrowLeft ArrowRight ArrowUp ArrowDown Enter Escape",
    child: child,
    ...rest,
  });

  const createDragClone = () => {
    const clone = wrapper.cloneNode(true);
    clone.style.position = "fixed";
    clone.style.top = "-1000px";
    clone.style.left = "-1000px";
    clone.style.width = `${wrapper.offsetWidth}px`;
    clone.style.opacity = String(dragOpacity);
    clone.style.transform = dragTransform;
    clone.style.transition = "none";
    clone.style.pointerEvents = "none";
    clone.style.zIndex = "99999";
    clone.style.backgroundColor = dragBackground;
    clone.style.border = `${dragBorderWidth}px ${dragBorderStyle} ${dragBorderColor}`;
    clone.style.borderRadius = toREM(dragBorderRadius);
    document.body.appendChild(clone);
    return clone;
  };

  wrapper.addEventListener("dragstart", (e) => {
    if (disabled) {
      e.preventDefault();
      return false;
    }

    window.__dragData = {
      data: data,
      group: group,
      dragId: dragId,
    };

    e.dataTransfer.setData("text/plain", dragId);
    e.dataTransfer.effectAllowed = "copy";

    if (cloneOnDrag && !dragImage) {
      dragClone = createDragClone();
      e.dataTransfer.setDragImage(dragClone, dragOffsetX, dragOffsetY);
    } else if (dragImage) {
      e.dataTransfer.setDragImage(dragImage, dragOffsetX, dragOffsetY);
    } else {
      const emptyImg = new Image();
      emptyImg.src =
        "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
      e.dataTransfer.setDragImage(emptyImg, 0, 0);
    }

    wrapper.style.opacity = String(opacity);
    wrapper.style.cursor = "grabbing";

    if (onDragStart) onDragStart(e, data);
  });

  wrapper.addEventListener("dragend", (e) => {
    wrapper.style.opacity = "";
    wrapper.style.cursor = "grab";

    if (dragClone && dragClone.parentNode) {
      dragClone.parentNode.removeChild(dragClone);
      dragClone = null;
    }

    setTimeout(() => {
      if (window.__dragData?.dragId === dragId) {
        window.__dragData = null;
      }
    }, 100);

    if (onDragEnd) onDragEnd(e, data);
  });

  // ==========================================================================
  // POINTER PATH (touch and pen)
  // ==========================================================================
  // HTML5 drag events never fire on a touch screen, and FletBox ships to
  // Android and iOS. A long press lifts the widget, a ghost follows the finger,
  // and the drop speaks the same custom-event protocol DroppBox listens to, so
  // there is one drop path for every input.
  let pointer = null;
  let pressTimer = null;

  const droppableUnder = (x, y) => {
    // The ghost follows the finger, so the topmost element is often the ghost
    // itself: walk the stack and take the first real drop zone under it.
    for (const node of document.elementsFromPoint(x, y)) {
      const zone = node.closest ? node.closest("[data-fb-drop]") : null;
      if (zone) return zone;
    }
    return null;
  };

  const leaveTarget = () => {
    if (!pointer?.target) return;
    pointer.target.dispatchEvent(new CustomEvent("fletbox:dragleave"));
    pointer.target = null;
  };

  const lift = () => {
    if (!pointer || pointer.active) return;
    pointer.active = true;
    window.__dragData = { data, group, dragId };
    const ghost = wrapper.cloneNode(true);
    Object.assign(ghost.style, {
      position: "fixed",
      left: `${pointer.x}px`,
      top: `${pointer.y}px`,
      width: `${wrapper.offsetWidth}px`,
      transform: "translate(-50%, -50%)",
      pointerEvents: "none",
      zIndex: "99999",
      opacity: String(dragOpacity),
      margin: "0",
    });
    document.body.appendChild(ghost);
    pointer.ghost = ghost;
    wrapper.style.opacity = String(opacity);
    if (onDragStart) onDragStart(pointer.event, data);
  };

  const removeWindowListeners = () => {
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerCancel);
  };

  const endPointer = (event, cancelled) => {
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
    removeWindowListeners();
    if (!pointer) return;
    if (pointer.active) {
      if (!cancelled && pointer.target) {
        pointer.target.dispatchEvent(
          new CustomEvent("fletbox:drop", { detail: { dragData: window.__dragData, event } }),
        );
      }
      leaveTarget();
      pointer.ghost?.remove();
      wrapper.style.opacity = "";
      window.__dragData = null;
      if (onDragEnd) onDragEnd(event, data);
    }
    pointer = null;
  };

  const onPointerDown = (event) => {
    if (disabled || event.pointerType === "mouse" || event.isPrimary === false) return;
    // Window listeners live only for the touch/pen gesture itself: a page
    // with hundreds of DraggBox instances (a repeated canvas list, the
    // widget catalog) otherwise pays a pointermove handler per instance on
    // every mouse move, forever.
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerCancel);
    pointer = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      active: false,
      ghost: null,
      target: null,
      event,
    };
    pressTimer = longPressMs > 0 ? setTimeout(lift, longPressMs) : null;
  };

  const onPointerMove = (event) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    if (!pointer.active) {
      const dist = Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY);
      if (longPressMs === 0 && dist > 8) {
        // No long press configured: movement itself is the drag intent
        // (the host owns scrolling via touch-action, not this gesture).
        lift();
      } else if (dist > 10) {
        // Moving before the long press is a scroll, not a drag.
        clearTimeout(pressTimer);
        pressTimer = null;
        pointer = null;
      }
      return;
    }
    event.preventDefault();
    if (pointer.ghost) {
      pointer.ghost.style.left = `${pointer.x}px`;
      pointer.ghost.style.top = `${pointer.y}px`;
    }
    const target = droppableUnder(pointer.x, pointer.y);
    if (target !== pointer.target) {
      leaveTarget();
      if (target) {
        target.dispatchEvent(
          new CustomEvent("fletbox:dragover", { detail: { dragData: window.__dragData } }),
        );
        pointer.target = target;
      }
    }
  };

  const onPointerUp = (event) => {
    if (pointer && event.pointerId === pointer.id) endPointer(event, false);
  };
  const onPointerCancel = (event) => {
    if (pointer && event.pointerId === pointer.id) endPointer(event, true);
  };

  wrapper.addEventListener("pointerdown", onPointerDown);

  // ==========================================================================
  // KEYBOARD PATH
  // ==========================================================================
  let keyboardTarget = null;
  let keyboardIndex = -1;
  // While a keyboard drag is active the widget is the panel: Tab stays in it
  // until Enter drops or Escape cancels, and the release hands focus back.
  let releaseKeyboardScope = null;

  const zones = () =>
    [...document.querySelectorAll("[data-fb-drop]")].filter(
      (zone) => zone !== wrapper && !zone.contains(wrapper),
    );

  const focusZone = (index) => {
    const list = zones();
    if (!list.length) return;
    keyboardIndex = index;
    const next = list[((index % list.length) + list.length) % list.length];
    if (keyboardTarget === next) return;
    leaveTarget();
    keyboardTarget = next;
    next.dispatchEvent(
      new CustomEvent("fletbox:dragover", { detail: { dragData: window.__dragData } }),
    );
  };

  const finishKeyboard = () => {
    if (keyboardTarget) {
      keyboardTarget.dispatchEvent(new CustomEvent("fletbox:dragleave"));
      keyboardTarget = null;
    }
    keyboardIndex = -1;
    window.__dragData = null;
    wrapper.style.opacity = "";
    wrapper.setAttribute("aria-grabbed", "false");
    if (releaseKeyboardScope) {
      releaseKeyboardScope();
      releaseKeyboardScope = null;
    }
    if (onDragEnd) onDragEnd(null, data);
  };

  const onKeyDown = (event) => {
    if (disabled) return;
    const grabbed = wrapper.getAttribute("aria-grabbed") === "true";
    if (!grabbed) {
      if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        window.__dragData = { data, group, dragId };
        wrapper.setAttribute("aria-grabbed", "true");
        wrapper.style.opacity = String(opacity);
        releaseKeyboardScope = trapFocus(wrapper);
        if (onDragStart) onDragStart(event, data);
        focusZone(0);
      }
      return;
    }
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      focusZone(keyboardIndex + 1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      focusZone(keyboardIndex - 1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (keyboardTarget) {
        keyboardTarget.dispatchEvent(
          new CustomEvent("fletbox:drop", { detail: { dragData: window.__dragData, event } }),
        );
      }
      finishKeyboard();
    } else if (event.key === "Escape") {
      event.preventDefault();
      finishKeyboard();
    }
  };
  wrapper.setAttribute("aria-grabbed", "false");
  wrapper.addEventListener("keydown", onKeyDown);

  // FIX [DRAGBOX-1]: if the widget is unmounted while a drag is in progress,
  // `dragend` never fires and the clone stays in document.body forever.
  wrapper.onUnmount(() => {
    if (dragClone && dragClone.parentNode) {
      dragClone.parentNode.removeChild(dragClone);
      dragClone = null;
    }
    if (pressTimer) clearTimeout(pressTimer);
    if (releaseKeyboardScope) releaseKeyboardScope();
    pointer?.ghost?.remove();
    pointer = null;
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", onPointerCancel);
  });

  // The drag state is closure state every handler above reads at drag time,
  // so live props just reassign it (and re-sync the draggable surface).
  composeUpdate(
    wrapper,
    ["data", "group", "disabled", "onDragStart", "onDragEnd", "dragImage", "cloneOnDrag", "opacity", "longPressMs"],
    (next) => {
      if (next.data !== undefined) data = next.data;
      if (next.group !== undefined) group = next.group;
      if (next.onDragStart !== undefined) onDragStart = next.onDragStart;
      if (next.onDragEnd !== undefined) onDragEnd = next.onDragEnd;
      if (next.dragImage !== undefined) dragImage = next.dragImage;
      if (next.cloneOnDrag !== undefined) cloneOnDrag = next.cloneOnDrag;
      if (next.opacity !== undefined) opacity = next.opacity;
      if (next.longPressMs !== undefined) longPressMs = next.longPressMs;
      if (next.disabled !== undefined) {
        disabled = Boolean(next.disabled);
        wrapper.draggable = !disabled;
        wrapper.tabIndex = disabled ? -1 : 0;
        wrapper.style.cursor = disabled ? "default" : "grab";
      }
    },
  );

  return wrapper;
};

export default DraggBox;
