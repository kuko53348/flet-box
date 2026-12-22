/**
 * @file InteractiveViewer.js
 * @description A pan/zoom surface: the child is moved and scaled by drag,
 * wheel and pinch inside a clipped box. The transform is readable from code
 * (getTransform) and settable (update({ scale }), reset, zoomIn, zoomOut).
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const INTERACTIVE_KEYS = ["scale", "minScale", "maxScale", "panEnabled", "scaleEnabled", "child"];

/**
 * A pan/zoom viewport around one child.
 *
 * @param {Object} [props]
 * @param {HTMLElement} [props.child] - The content to move and scale.
 * @param {number} [props.scale=1] - Initial scale.
 * @param {number} [props.minScale=0.5] - Smallest scale the gesture may reach.
 * @param {number} [props.maxScale=4] - Largest scale the gesture may reach.
 * @param {boolean} [props.panEnabled=true] - Whether dragging moves the content.
 * @param {boolean} [props.scaleEnabled=true] - Whether wheel and pinch scale it.
 * @param {number|string} [props.width="100%"]
 * @param {number|string} [props.height=320]
 * @param {Function} [props.onTransform] - Called with { scale, x, y } after every change.
 * @returns {HTMLElement} The viewport, with reset/zoomIn/zoomOut/getTransform.
 */
export const InteractiveViewer = (props = {}) => {
  let {
    child,
    scale = 1,
    minScale = 0.5,
    maxScale = 4,
    panEnabled = true,
    scaleEnabled = true,
    width = "100%",
    height = 320,
    label = "Interactive viewer",
    onTransform,
    ...rest
  } = props;

  let currentScale = Number(scale) || 1;
  let offsetX = 0;
  let offsetY = 0;

  const container = WidgetFactory({
    tag: "div",
    widgetName: "InteractiveViewer",
    width,
    height,
    overflow: "hidden",
    position: "relative",
    touchAction: "none",
    cursor: panEnabled ? "grab" : "default",
    userSelect: "none",
    // The keyboard is the path a pointer-free reader has to the same transform.
    tabIndex: 0,
    role: "group",
    "aria-label": String(label),
    onKeyDown: (event) => {
      const step = 16;
      if (
        event.key === "ArrowLeft" ||
        event.key === "ArrowRight" ||
        event.key === "ArrowUp" ||
        event.key === "ArrowDown"
      ) {
        if (!panEnabled) return;
        event.preventDefault();
        if (event.key === "ArrowLeft") offsetX -= step;
        else if (event.key === "ArrowRight") offsetX += step;
        else if (event.key === "ArrowUp") offsetY -= step;
        else offsetY += step;
        paint();
        return;
      }
      if (event.key === "0") {
        currentScale = 1;
        offsetX = 0;
        offsetY = 0;
        paint();
        return;
      }
      if (event.key === "+" || event.key === "=" || event.key === "-") {
        if (!scaleEnabled) return;
        event.preventDefault();
        centreZoom(event.key === "-" ? 1 / 1.2 : 1.2);
      }
    },
    ...rest,
  });

  const content = WidgetFactory({
    tag: "div",
    position: "absolute",
    left: 0,
    top: 0,
    width: "100%",
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    transformOrigin: "0 0",
    willChange: "transform",
  });
  content.setAttribute("data-fb-interactive-content", "");
  if (child) content.appendChild(child);
  container.appendChild(content);

  const clampScale = (value) => Math.min(Math.max(value, minScale), maxScale);

  const paint = () => {
    content.style.transform =
      "translate(" + offsetX + "px, " + offsetY + "px) scale(" + currentScale + ")";
    container.setAttribute("data-scale", String(currentScale));
    if (typeof onTransform === "function") {
      onTransform({ scale: currentScale, x: offsetX, y: offsetY });
    }
  };
  paint();

  /** Zooms while keeping the point under (clientX, clientY) still. */
  const zoomAt = (nextScale, clientX, clientY) => {
    const rect = container.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const clamped = clampScale(nextScale);
    if (clamped === currentScale) return;
    offsetX = px - (px - offsetX) * (clamped / currentScale);
    offsetY = py - (py - offsetY) * (clamped / currentScale);
    currentScale = clamped;
    paint();
  };

  const onWheel = (event) => {
    if (!scaleEnabled) return;
    event.preventDefault();
    zoomAt(currentScale * Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY);
  };
  container.addEventListener("wheel", onWheel, { passive: false });

  const pointers = new Map();
  let dragStart = null;
  let pinchStart = null;

  const capture = (event, take) => {
    try {
      if (take) container.setPointerCapture?.(event.pointerId);
      else container.releasePointerCapture?.(event.pointerId);
    } catch (error) {
      // A synthetic pointer has no active capture; the gesture still works.
    }
  };

  const onPointerDown = (event) => {
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    capture(event, true);
    if (pointers.size === 1) {
      dragStart = { x: event.clientX, y: event.clientY, ox: offsetX, oy: offsetY };
      if (panEnabled) container.style.cursor = "grabbing";
    } else if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      pinchStart = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        scale: currentScale,
        cx: (a.x + b.x) / 2,
        cy: (a.y + b.y) / 2,
      };
      dragStart = null;
    }
  };

  const onPointerMove = (event) => {
    if (!pointers.has(event.pointerId)) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2 && pinchStart && scaleEnabled) {
      const [a, b] = [...pointers.values()];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinchStart.distance > 0) {
        zoomAt(pinchStart.scale * (distance / pinchStart.distance), pinchStart.cx, pinchStart.cy);
      }
      return;
    }
    if (dragStart && panEnabled) {
      offsetX = dragStart.ox + (event.clientX - dragStart.x);
      offsetY = dragStart.oy + (event.clientY - dragStart.y);
      paint();
    }
  };

  const onPointerUp = (event) => {
    pointers.delete(event.pointerId);
    capture(event, false);
    if (pointers.size === 0) {
      dragStart = null;
      pinchStart = null;
      container.style.cursor = panEnabled ? "grab" : "default";
    } else if (pointers.size === 1) {
      const [only] = [...pointers.values()];
      dragStart = { x: only.x, y: only.y, ox: offsetX, oy: offsetY };
      pinchStart = null;
    }
  };

  container.addEventListener("pointerdown", onPointerDown);
  container.addEventListener("pointermove", onPointerMove);
  container.addEventListener("pointerup", onPointerUp);
  container.addEventListener("pointercancel", onPointerUp);

  const centreZoom = (factor) => {
    const rect = container.getBoundingClientRect();
    zoomAt(currentScale * factor, rect.left + rect.width / 2, rect.top + rect.height / 2);
  };

  container.reset = () => {
    currentScale = 1;
    offsetX = 0;
    offsetY = 0;
    paint();
  };
  container.zoomIn = () => centreZoom(1.2);
  container.zoomOut = () => centreZoom(1 / 1.2);
  container.getTransform = () => ({ scale: currentScale, x: offsetX, y: offsetY });

  composeUpdate(container, INTERACTIVE_KEYS, (next) => {
    if (next.scale !== undefined) {
      currentScale = clampScale(Number(next.scale) || 1);
      paint();
    }
    if (next.minScale !== undefined) minScale = Number(next.minScale);
    if (next.maxScale !== undefined) maxScale = Number(next.maxScale);
    if (next.panEnabled !== undefined) {
      panEnabled = Boolean(next.panEnabled);
      container.style.cursor = panEnabled ? "grab" : "default";
    }
    if (next.scaleEnabled !== undefined) scaleEnabled = Boolean(next.scaleEnabled);
    if (next.child !== undefined) {
      content.replaceChildren();
      if (next.child) content.appendChild(next.child);
    }
  });

  container.onUnmount(() => {
    container.removeEventListener("wheel", onWheel);
    container.removeEventListener("pointerdown", onPointerDown);
    container.removeEventListener("pointermove", onPointerMove);
    container.removeEventListener("pointerup", onPointerUp);
    container.removeEventListener("pointercancel", onPointerUp);
  });

  return container;
};

export default InteractiveViewer;
