/**
 * @file ScrollRow.js
 * @description A horizontal strip: one row that scrolls sideways instead of
 * wrapping or squeezing its children.
 */
import { WidgetFactory } from "../widget-factory/index.js";

/**
 * A horizontal scroller.
 *
 * Children keep their natural width (`flexShrink: 0` would be per child, so the
 * row itself does not wrap) and the row scrolls on the x axis only. The
 * scrollbar is hidden by default: a strip of cards is scrolled by touch or
 * trackpad, and the bar under it is chrome a phone never shows anyway.
 *
 * @param {Object} [props]
 * @param {Array} [props.children] - The strip's content.
 * @param {number} [props.gap=12] - Space between children, in framework units.
 * @param {number} [props.padding=0] - Inner gutter, in framework units.
 * @param {boolean} [props.showScrollbar=false] - Keep the native scrollbar.
 * @returns {HTMLElement} The root row.
 */
export const ScrollRow = (props = {}) => {
  const { gap = 12, padding = 0, showScrollbar = false, ...rest } = props;

  return WidgetFactory({
    tag: "div",
    widgetName: "ScrollRow",
    display: "flex",
    flexDirection: "row",
    alignItems: "stretch",
    overflowX: "auto",
    overflowY: "hidden",
    // A hidden bar must not hide the scroll itself: the row still scrolls by
    // touch, wheel and keyboard (the browser keeps it focusable).
    scrollbarWidth: showScrollbar ? undefined : "none",
    gap,
    padding,
    ...rest,
  });
};

export default ScrollRow;
