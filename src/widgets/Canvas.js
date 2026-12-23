/**
 * @file Canvas.js
 * @description Thin wrapper around a native `<canvas>` element.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { toREM } from "../utils/units.js";
import { watchResize } from "../utils/resizeWatcher.js";

const isCssSize = (v) => typeof v === "string" && /[%a-z]/i.test(v);

/**
 * A native canvas as a widget.
 *
 * Without `pixelRatio` the buffer is the number you wrote (a number `width`
 * sets the drawing buffer, a CSS string sets the box). With `pixelRatio` the
 * CSS box is the design size and the buffer is the real pixels behind it, so
 * the drawing is sharp on a phone; `autoResize` keeps that buffer matched to
 * the box through a ResizeObserver and reports every box in `onResize`.
 *
 * @param {Object} [props]
 * @param {number|string} [props.width] - Box width, or buffer width without `pixelRatio`.
 * @param {number|string} [props.height] - Box height, or buffer height without `pixelRatio`.
 * @param {number} [props.bufferWidth] - Explicit buffer width.
 * @param {number} [props.bufferHeight] - Explicit buffer height.
 * @param {number|"auto"} [props.pixelRatio] - Opt in: buffer = CSS box × this (`"auto"` reads the device's).
 * @param {boolean} [props.autoResize=false] - Follow the box with a ResizeObserver.
 * @param {(box: { width: number, height: number }) => void} [props.onResize] - Called with every observed box.
 * @returns {HTMLCanvasElement}
 */
export const Canvas = (props = {}) => {
  let {
    width,
    height,
    bufferWidth,
    bufferHeight,
    pixelRatio,
    autoResize = false,
    onResize,
    ref,
    ...rest
  } = props;
  const canvas = WidgetFactory({
    tag: "canvas",
    widgetName: "Canvas",
    ...rest,
  });

  // Opt-in: without `pixelRatio` the buffer is the number the caller wrote.
  const sharp = pixelRatio !== undefined;
  const ratio = () =>
    pixelRatio === "auto"
      ? (globalThis.devicePixelRatio || 1)
      : Math.max(0.5, Number(pixelRatio) || 1);

  // If explicit buffer dims are given, width/height describe display size.
  // Otherwise, string sizes are CSS and number sizes are buffer-only (intrinsic).
  // The buffer is only rewritten when a dimension actually changes: assigning
  // canvas.width — even to the same value — clears the drawing.
  let appliedBufferWidth;
  let appliedBufferHeight;
  const setBuffer = (w, h) => {
    if (w !== undefined && w !== appliedBufferWidth) {
      canvas.width = w;
      appliedBufferWidth = w;
    }
    if (h !== undefined && h !== appliedBufferHeight) {
      canvas.height = h;
      appliedBufferHeight = h;
    }
  };

  const applySize = () => {
    if (sharp) {
      // The box is the design size, in framework units when it is a number.
      if (typeof width === "number") canvas.style.width = toREM(width);
      else if (width !== undefined) canvas.style.width = width;
      if (typeof height === "number") canvas.style.height = toREM(height);
      else if (height !== undefined) canvas.style.height = height;

      // A percentage box must fill the real container, not a shrink-to-fit
      // wrapper sized by the canvas's intrinsic buffer: make the box block and
      // its parent full-width so the canvas follows the host (the 600px
      // default came from the buffer/attribute, not the CSS size).
      if (isCssSize(width) || isCssSize(height)) {
        canvas.style.display = "block";
        if (canvas.parentElement) canvas.parentElement.style.width = "100%";
      }

      if (bufferWidth !== undefined || bufferHeight !== undefined) {
        setBuffer(bufferWidth, bufferHeight);
        return;
      }
      const rect = canvas.getBoundingClientRect();
      if (rect.width && rect.height) {
        setBuffer(Math.round(rect.width * ratio()), Math.round(rect.height * ratio()));
      } else {
        // Not mounted yet: no box to measure, so start from the design size.
        setBuffer(
          typeof width === "number" ? Math.round(width * ratio()) : undefined,
          typeof height === "number" ? Math.round(height * ratio()) : undefined,
        );
      }
      return;
    }

    const hasExplicitBuffer = bufferWidth !== undefined || bufferHeight !== undefined;
    const bw = bufferWidth !== undefined ? bufferWidth : (isCssSize(width) ? undefined : width);
    const bh = bufferHeight !== undefined ? bufferHeight : (isCssSize(height) ? undefined : height);
    setBuffer(bw, bh);

    if (isCssSize(width)) canvas.style.width = width;
    else if (hasExplicitBuffer && width !== undefined) canvas.style.width = toREM(width);
    else canvas.style.width = "";
    if (isCssSize(height)) canvas.style.height = height;
    else if (hasExplicitBuffer && height !== undefined) canvas.style.height = toREM(height);
    else canvas.style.height = "";
  };
  applySize();

  if (sharp) canvas.onMount(() => applySize());

  if (autoResize) {
    // The app's one ResizeObserver, not a private one per canvas.
    const stopWatching = watchResize(canvas, (entry) => {
      const box = entry && entry.contentRect;
      if (!box) return;
      // The buffer follows the box (times the pixel ratio when it is on); the
      // resize itself clears the drawing, which is what onResize is for.
      setBuffer(
        Math.round(box.width * (sharp ? ratio() : 1)),
        Math.round(box.height * (sharp ? ratio() : 1)),
      );
      if (typeof onResize === "function") onResize({ width: box.width, height: box.height });
    });
    canvas.onUnmount(stopWatching);
  }

  composeUpdate(
    canvas,
    ["width", "height", "bufferWidth", "bufferHeight", "pixelRatio"],
    (next) => {
      // Null removes the prop (factory convention): assigning it as the buffer
      // size reset canvas.width to 0 and erased the drawing.
      if (next.width !== undefined) width = next.width ?? undefined;
      if (next.height !== undefined) height = next.height ?? undefined;
      if (next.bufferWidth !== undefined) bufferWidth = next.bufferWidth ?? undefined;
      if (next.bufferHeight !== undefined) bufferHeight = next.bufferHeight ?? undefined;
      if (next.pixelRatio !== undefined) pixelRatio = next.pixelRatio;
      applySize();
    },
  );

  if (typeof ref === "function") ref(canvas);
  return canvas;
};

export default Canvas;
