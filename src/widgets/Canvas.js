/**
 * @file Canvas.js
 * @description Thin wrapper around a native `<canvas>` element.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";

const isCssSize = (v) => typeof v === "string" && /[%a-z]/i.test(v);

export const Canvas = (props = {}) => {
  let { width, height, bufferWidth, bufferHeight, ref, ...rest } = props;
  const canvas = WidgetFactory({
    tag: "canvas",
    widgetName: "Canvas",
    ...rest,
  });

  // If explicit buffer dims are given, width/height describe display size.
  // Otherwise, string sizes are CSS and number sizes are buffer-only (intrinsic).
  // The buffer is only rewritten when a dimension actually changes: assigning
  // canvas.width — even to the same value — clears the drawing.
  let appliedBufferWidth;
  let appliedBufferHeight;
  const applySize = () => {
    const hasExplicitBuffer = bufferWidth !== undefined || bufferHeight !== undefined;
    const bw = bufferWidth !== undefined ? bufferWidth : (isCssSize(width) ? undefined : width);
    const bh = bufferHeight !== undefined ? bufferHeight : (isCssSize(height) ? undefined : height);
    if (bw !== undefined && bw !== appliedBufferWidth) {
      canvas.width = bw;
      appliedBufferWidth = bw;
    }
    if (bh !== undefined && bh !== appliedBufferHeight) {
      canvas.height = bh;
      appliedBufferHeight = bh;
    }

    if (isCssSize(width)) canvas.style.width = width;
    else if (hasExplicitBuffer && width !== undefined) canvas.style.width = `${width}px`;
    else canvas.style.width = "";
    if (isCssSize(height)) canvas.style.height = height;
    else if (hasExplicitBuffer && height !== undefined) canvas.style.height = `${height}px`;
    else canvas.style.height = "";
  };
  applySize();

  composeUpdate(canvas, ["width", "height", "bufferWidth", "bufferHeight"], (next) => {
    // Null removes the prop (factory convention): assigning it as the buffer
    // size reset canvas.width to 0 and erased the drawing.
    if (next.width !== undefined) width = next.width ?? undefined;
    if (next.height !== undefined) height = next.height ?? undefined;
    if (next.bufferWidth !== undefined) bufferWidth = next.bufferWidth ?? undefined;
    if (next.bufferHeight !== undefined) bufferHeight = next.bufferHeight ?? undefined;
    applySize();
  });

  if (typeof ref === "function") ref(canvas);
  return canvas;
};

export default Canvas;
