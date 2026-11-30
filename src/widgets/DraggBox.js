/**
 * @file DraggBox.js
 * @description Draggable wrapper that exposes drag events for drag-and-drop.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";

export const DraggBox = (props) => {
  const {
    child,
    data,
    group = "default",
    disabled = false,
    onDragStart,
    onDragEnd,
    dragImage,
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

  // FIX [DRAGBOX-1]: if the widget is unmounted while a drag is in progress,
  // `dragend` never fires and the clone stays in document.body forever.
  wrapper.onUnmount(() => {
    if (dragClone && dragClone.parentNode) {
      dragClone.parentNode.removeChild(dragClone);
      dragClone = null;
    }
  });

  return wrapper;
};

export default DraggBox;
