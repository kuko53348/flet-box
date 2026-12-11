/**
 * @file Column.js
 * @description Vertical flex layout container (default `flex-direction: column`).
 */
import { WidgetFactory } from "../widget-factory/index.js";

export const Column = (props = {}, childrenArg) => {
  const {
    display = "flex",
    flexDirection = "column",
    // `auto`, not "100%": as a Row child, a 100% width becomes the flex base
    // size, so every Column in a row claimed the whole row and crushed its
    // flex:1 siblings (a notification row rendered one word per line). In a
    // column or block parent `auto` still fills the width (block boxes and
    // align-items stretch), which is the only job the old default did.
    width = "auto",
    height = "auto",
    boxSizing = "border-box",
    ...rest
  } = props;

  return WidgetFactory({
    tag: "div",
    widgetName: "Column",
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

export default Column;
