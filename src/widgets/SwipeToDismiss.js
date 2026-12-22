/**
 * @file SwipeToDismiss.js
 * @description A row that leaves when it is swiped far enough, and springs
 * back when it is not.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { animateAsync, stopAnimation } from "../animations/animate.js";
import { MOTION } from "../animations/motion.js";
import { colors } from "../utils/themes.js";

/**
 * Wraps content in a horizontal swipe gesture.
 *
 * A drag follows the pointer only along the allowed direction; releasing past
 * `threshold` (a share of the width) animates the row out and removes it before
 * calling `onDismiss`, while a shorter one springs back. A mostly vertical drag
 * is left to the page. Motion goes through the engine, so reduced motion lands
 * the end state in one frame.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - The row being dismissed.
 * @param {Function} [props.onDismiss] - Called after the row left the DOM.
 * @param {"right"|"left"|"both"} [props.direction="right"] - Allowed travel.
 * @param {number} [props.threshold=0.35] - Share of the width that commits the swipe.
 * @param {HTMLElement|null} [props.background=null] - Widget revealed under the row.
 * @returns {HTMLElement} The root.
 */
export const SwipeToDismiss = (props = {}) => {
  const {
    child,
    onDismiss,
    direction = "right",
    threshold = 0.35,
    background = null,
    // The layer the other direction reveals (Flet's secondary_background).
    secondaryBackground = null,
    ...rest
  } = props;

  let dragging = false;
  let axis = null;
  let startX = 0;
  let startY = 0;
  let dx = 0;
  let pointerId = null;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "SwipeToDismiss",
    position: "relative",
    overflow: "hidden",
    // Vertical scrolling stays the page's; only the horizontal drag is ours.
    touchAction: "pan-y",
    ...rest,
  });

  let backgroundLayer = null;
  let secondaryLayer = null;
  if (background) {
    backgroundLayer = WidgetFactory({
      tag: "div",
      position: "absolute",
      inset: 0,
      display: "flex",
      alignItems: "center",
      justifyContent: direction === "left" ? "flex-end" : "flex-start",
      child: background,
    });
    backgroundLayer.setAttribute("data-fb-swipe-background", "");
    root.appendChild(backgroundLayer);
  }
  if (secondaryBackground) {
    secondaryLayer = WidgetFactory({
      tag: "div",
      position: "absolute",
      inset: 0,
      display: "none",
      alignItems: "center",
      justifyContent: "flex-end",
      child: secondaryBackground,
    });
    secondaryLayer.setAttribute("data-fb-swipe-secondary", "");
    root.appendChild(secondaryLayer);
  }

  /** Shows the layer the current drag direction reveals. */
  const paintBackgrounds = (offset) => {
    if (backgroundLayer) {
      backgroundLayer.style.display = offset < 0 && secondaryLayer ? "none" : "flex";
    }
    if (secondaryLayer) secondaryLayer.style.display = offset < 0 ? "flex" : "none";
  };

  const content = WidgetFactory({
    tag: "div",
    position: "relative",
    willChange: "transform",
    // The row must hide the background until it moves.
    backgroundColor: background ? colors.background : undefined,
    child,
  });
  root.appendChild(content);

  const endDrag = () => {
    dragging = false;
    axis = null;
    if (pointerId !== null) {
      try {
        root.releasePointerCapture?.(pointerId);
      } catch {
        // A synthetic pointer was never captured.
      }
      pointerId = null;
    }
  };

  const onDown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    dragging = true;
    axis = null;
    dx = 0;
    startX = event.clientX;
    startY = event.clientY;
    pointerId = event.pointerId ?? null;
    content.style.transition = "none";
    if (pointerId !== null) {
      try {
        root.setPointerCapture?.(pointerId);
      } catch {
        // A synthetic pointer cannot be captured; the listeners still work.
      }
    }
  };

  const onMove = (event) => {
    if (!dragging) return;
    const moveX = event.clientX - startX;
    const moveY = event.clientY - startY;
    if (!axis) {
      if (Math.abs(moveX) < 6 && Math.abs(moveY) < 6) return;
      axis = Math.abs(moveX) >= Math.abs(moveY) ? "x" : "y";
      if (axis === "y") {
        endDrag();
        return;
      }
    }
    dx = moveX;
    if (direction === "right") dx = Math.max(0, dx);
    else if (direction === "left") dx = Math.min(0, dx);
    content.style.transform = `translateX(${dx}px)`;
    paintBackgrounds(dx);
  };

  const onUp = () => {
    if (!dragging) return;
    const width = root.offsetWidth || 1;
    const limit = Math.max(0, Math.min(1, Number(threshold) || 0.35));
    const passed = Math.abs(dx) >= width * limit;
    endDrag();
    if (passed) {
      const sign = dx < 0 ? -1 : 1;
      animateAsync(content, "translateX", dx, sign * width, MOTION.duration.fast, MOTION.easing.exit)
        .then(() => {
          root.remove();
          if (typeof onDismiss === "function") onDismiss();
        });
    } else {
      paintBackgrounds(0);
      animateAsync(content, "translateX", dx, 0, MOTION.duration.base, MOTION.easing.enter);
    }
  };

  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerup", onUp);
  const onCancel = () => {
    endDrag();
    paintBackgrounds(0);
  };
  root.addEventListener("pointercancel", onCancel);
  root.onUnmount(() => {
    root.removeEventListener("pointerdown", onDown);
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerup", onUp);
    root.removeEventListener("pointercancel", onCancel);
    stopAnimation(content, "translateX");
  });

  return root;
};

export default SwipeToDismiss;
