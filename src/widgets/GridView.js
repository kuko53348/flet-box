/**
 * @file GridView.js
 * @description Grid preset of `ListView`: the same widget laid out as a CSS
 * grid (`display: grid`). GridView is ListView in grid mode (`wrapItems: true`),
 * so the grid engine lives in one place and this file only keeps the grid-first
 * API and widget name.
 */
import { ListView } from "./ListView.js";

/**
 * A real CSS grid: cells flow into a fixed number of columns and every cell is
 * in the DOM (no virtualization, no scroll viewport of its own). Rows size
 * themselves to their content unless `itemHeight` pins every row, or
 * `itemAspectRatio` derives each row's height from the column width.
 *
 * @param {Object} [props]
 * @returns {HTMLElement}
 */
export const GridView = (props = {}) => {
  const { itemAspectRatio, childAspectRatio } = props;
  const widgetProps = { ...props, wrapItems: true };
  if (itemAspectRatio !== undefined) widgetProps.itemAspectRatio = itemAspectRatio;
  else if (childAspectRatio !== undefined) widgetProps.itemAspectRatio = childAspectRatio;
  return ListView({ ...widgetProps }, { widgetName: "GridView" });
};

export default GridView;
