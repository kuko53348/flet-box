/**
 * @file Canvas.js
 * @description Thin wrapper around a native `<canvas>` element.
 */
import { WidgetFactory } from "../widget-factory/index.js";

export const Canvas = (props = {}) => {
  const { width, height, ref, ...rest } = props;
  const canvas = WidgetFactory({
    tag: "canvas",
    widgetName: "Canvas",
    ...rest,
  });

  if (width !== undefined) canvas.width = width;
  if (height !== undefined) canvas.height = height;
  if (typeof ref === "function") ref(canvas);
  return canvas;
};

export default Canvas;
