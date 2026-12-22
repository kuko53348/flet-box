/**
 * @file Divider.js
 * @description Horizontal/vertical rule with configurable thickness and margins.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";

export const Divider = (props = {}) => {
  const {
    // FIX [DIVIDER-1]: default was `colors.surface` — same color as the
    // background — making every divider invisible unless explicitly colored.
    color = colors.border,
    thickness = 1,
    margin = 16,
    // Flet's leading/trailing indent: inset along the line's own axis.
    leadingIndent = 0,
    trailingIndent = 0,
    orientation = "horizontal",
    width = "100%",
    height = "100%",
    flexShrink = 0,
    marginTop: propMarginTop,
    marginBottom: propMarginBottom,
    marginLeft: propMarginLeft,
    marginRight: propMarginRight,
    ...rest
  } = props;

  const isHorizontal = orientation === "horizontal";

  // Determine margin values with proper priority:
  // 1. Individual props (marginTop, marginBottom, etc.)
  // 2. margin object (margin.top, margin.bottom, etc.)
  // 3. margin number (applied to all sides)
  // 4. Default values

  let finalMarginTop = propMarginTop ?? 0;
  let finalMarginBottom = propMarginBottom ?? 0;
  let finalMarginLeft = propMarginLeft ?? 0;
  let finalMarginRight = propMarginRight ?? 0;

  if (typeof margin === "number") {
    // Individual props still win over the number, as documented.
    if (isHorizontal) {
      finalMarginTop = propMarginTop ?? margin;
      finalMarginBottom = propMarginBottom ?? margin;
    } else {
      finalMarginLeft = propMarginLeft ?? margin;
      finalMarginRight = propMarginRight ?? margin;
    }
  } else if (margin && typeof margin === "object") {
    if (isHorizontal) {
      finalMarginTop = margin.top ?? finalMarginTop;
      finalMarginBottom = margin.bottom ?? finalMarginBottom;
    } else {
      finalMarginLeft = margin.left ?? finalMarginLeft;
      finalMarginRight = margin.right ?? finalMarginRight;
    }
  }

  // If margin is a string, use it directly (overrides everything)
  const useMarginString = typeof margin === "string";

  // Createste widget
  const widget = WidgetFactory({
    tag: "div",
    widgetName: "Divider",
    backgroundColor: color,
    flexShrink: flexShrink,
    ...rest,
  });

  // Apply divider-specific props
  if (isHorizontal) {
    widget.update({
      height: thickness,
      width: width,
      marginTop: finalMarginTop,
      marginBottom: finalMarginBottom,
      marginLeft: leadingIndent,
      marginRight: trailingIndent,
    });
  } else {
    widget.update({
      width: thickness,
      height: height,
      minHeight: 1,
      marginLeft: finalMarginLeft,
      marginRight: finalMarginRight,
      marginTop: leadingIndent,
      marginBottom: trailingIndent,
    });
  }

  // If margin is a string, apply it directly (overrides individual margins)
  if (useMarginString) {
    widget.update({ margin: margin });
  }

  return widget;
};

export default Divider;
