/**
 * @file Canvas.js
 * @description Thin wrapper around a native `<canvas>` element.
 */
import { WidgetFactory } from "../widget-factory/index.js";

const isCssSize = (v) => typeof v === "string" && /[%a-z]/i.test(v);

export const Canvas = (props = {}) => {
  const { width, height, bufferWidth, bufferHeight, ref, ...rest } = props;
  const canvas = WidgetFactory({
    tag: "canvas",
    widgetName: "Canvas",
    ...rest,
  });

  const hasExplicitBuffer = bufferWidth !== undefined || bufferHeight !== undefined;
  const bw = bufferWidth !== undefined ? bufferWidth : (isCssSize(width) ? undefined : width);
  const bh = bufferHeight !== undefined ? bufferHeight : (isCssSize(height) ? undefined : height);
  if (bw !== undefined) canvas.width = bw;
  if (bh !== undefined) canvas.height = bh;

  // If explicit buffer dims are given, width/height describe display size.
  // Otherwise, string sizes are CSS and number sizes are buffer-only (intrinsic).
  if (isCssSize(width)) canvas.style.width = width;
  else if (hasExplicitBuffer && width !== undefined) canvas.style.width = `${width}px`;
  if (isCssSize(height)) canvas.style.height = height;
  else if (hasExplicitBuffer && height !== undefined) canvas.style.height = `${height}px`;

  if (typeof ref === "function") ref(canvas);
  return canvas;
};

export default Canvas;
