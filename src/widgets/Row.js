/**
 * @file Row.js
 * @description Horizontal flex layout container (default `flex-direction: row`).
 */
import { WidgetFactory } from "../widget-factory/index.js";

export const Row = (props = {}, childrenArg) => {
  const {
    display = "flex",
    flexDirection = "row",
    // `auto`, like Column: a 100% default makes a Row nested in a Row claim
    // the whole parent as its flex base size and crush its siblings. Block
    // flow and cross-axis stretch already give it the full width where the
    // old default was load-bearing.
    width = "auto",
    height = "auto",
    boxSizing = "border-box",
    ...rest
  } = props;

  return WidgetFactory({
    tag: "div",
    widgetName: "Row",
    display: display,
    flexDirection: flexDirection,
    width: width,
    height: height,
    boxSizing: boxSizing,
    ...(childrenArg !== undefined && rest.child === undefined && rest.children === undefined
      ? { children: Array.isArray(childrenArg) ? childrenArg : [childrenArg] }
      : {}),
    ...rest,
  });
};

export default Row;
