/**
 * @file Page.js
 * @description The frame of a screen body: a centered column with a readable
 * maximum width and the page gutter.
 */
import { WidgetFactory } from "../widget-factory/index.js";

/**
 * A screen body that stays readable on a wide window.
 *
 * It is the `width: 100%, maxWidth, alignSelf: center` column every screen
 * wrote by hand. The width is a ceiling, not a size: on a phone the page fills
 * the viewport, and past `maxWidth` the content stops growing and centers.
 *
 * @param {Object} [props]
 * @param {number} [props.maxWidth=640] - Widest the content gets, in framework units.
 * @param {number} [props.padding=16] - Page gutter on every side.
 * @param {number} [props.gap=0] - Space between children.
 * @param {boolean} [props.centered=true] - Center the column when the parent is wider.
 * @param {Array} [props.children] - The screen's content.
 * @returns {HTMLElement} The root column.
 */
export const Page = (props = {}) => {
  const {
    maxWidth = 640,
    padding = 16,
    gap = 0,
    centered = true,
    ...rest
  } = props;

  return WidgetFactory({
    tag: "div",
    widgetName: "Page",
    width: "100%",
    maxWidth,
    alignSelf: centered ? "center" : undefined,
    padding,
    display: "flex",
    flexDirection: "column",
    gap,
    ...rest,
  });
};

export default Page;
