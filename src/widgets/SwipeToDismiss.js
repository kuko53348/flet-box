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
 * @param {HTMLElement|null} [props.secondaryBackground=null] - Widget revealed
 *   when the row is swiped the other way.
 * @param {Function} [props.confirmDismiss] - Called with "left" or "right" before
 *   the row leaves; a false (or a promise of false) springs it back.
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
    // Asked before the row leaves (Flet's on_confirm_dismiss).
    confirmDismiss,
    // How long the exit and the spring back take (Flet's movement_duration).
    movementDuration,
    // Live drag details (Flet's on_update).
    onUpdate,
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
  content.setAttribute("data-fb-swipe-content", "");
  root.appendChild(content);

  /** The caller's gesture time, or the motion scale's step. */
  const durationOr = (fallback) =>
    Number.isFinite(Number(movementDuration)) && Number(movementDuration) >= 0
      ? Number(movementDuration)
      : fallback;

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
    if (typeof onUpdate === "function") {
      onUpdate({
        direction: dx === 0 ? null : dx < 0 ? "left" : "right",
        offset: dx,
        progress: Math.min(1, Math.abs(dx) / (root.offsetWidth || 1)),
      });
    }
  };

  const springBack = (offset) => {
    paintBackgrounds(0);
    animateAsync(content, "translateX", offset, 0, durationOr(MOTION.duration.base), MOTION.easing.enter);
  };

  const dismiss = (offset, width) => {
    const sign = offset < 0 ? -1 : 1;
    animateAsync(content, "translateX", offset, sign * width, durationOr(MOTION.duration.fast), MOTION.easing.exit)
      .then(() => {
        root.remove();
        if (typeof onDismiss === "function") onDismiss();
      });
  };

  const onUp = () => {
    if (!dragging) return;
    const width = root.offsetWidth || 1;
    // Flet's dismiss_thresholds: a map keyed by direction, or one number.
    const configured =
      threshold && typeof threshold === "object"
        ? dx < 0
          ? threshold.left
          : threshold.right
        : threshold;
    const limit = Math.max(0, Math.min(1, Number(configured) || 0.35));
    const offset = dx;
    const passed = Math.abs(offset) >= width * limit;
    endDrag();
    if (!passed) {
      springBack(offset);
      return;
    }
    let verdict = true;
    if (typeof confirmDismiss === "function") {
      try {
        verdict = confirmDismiss(offset < 0 ? "left" : "right");
      } catch (error) {
        console.warn("⚠️ [SwipeToDismiss] confirmDismiss threw:", error);
        verdict = false;
      }
    }
    // Anything but an explicit false is a yes, the way a missing answer is.
    const settle = (value) => {
      if (value === false) springBack(offset);
      else dismiss(offset, width);
    };
    if (verdict && typeof verdict.then === "function") {
      verdict.then(settle, () => settle(false));
    } else {
      settle(verdict);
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
