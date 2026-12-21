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
 * With `virtual: true` it is ListView's virtualized grid instead: a bounded
 * scroll viewport that keeps only the visible rows in the DOM, with
 * `itemHeight` (or `itemSize`) as the fixed row pitch.
 *
 * @param {Object} [props]
 * @returns {HTMLElement}
 */
export const GridView = (props = {}) => {
  // Virtual mode is ListView's virtualized grid: fixed row pitch inside a
  // scroll viewport. These are the grid-first names, translated to the list's.
  if (props.virtual) {
    const columns = props.columns ?? props.crossAxisCount ?? 2;
    const rawRowHeight = props.itemHeight ?? props.itemSize;
    const itemSize =
      Number.isFinite(Number(rawRowHeight)) && Number(rawRowHeight) > 0
        ? Number(rawRowHeight)
        : 60;
    const gap = props.gap ?? props.spacing ?? 0;
    const {
      columns: _columns,
      crossAxisCount: _crossAxisCount,
      itemHeight: _itemHeight,
      itemSize: _itemSize,
      spacing: _spacing,
      gap: _gap,
      // A CSS-grid-only prop: a virtual row has no track width to derive its
      // height from, so the row pitch is the honest input here.
      itemAspectRatio: _itemAspectRatio,
      childAspectRatio: _childAspectRatio,
      gridAutoRows: _gridAutoRows,
      ...rest
    } = props;
    return ListView(
      { ...rest, wrapItems: true, crossAxisCount: columns, itemSize, gap },
      { widgetName: "GridView" },
    );
  }
  const { itemAspectRatio, childAspectRatio } = props;
  const widgetProps = { ...props, wrapItems: true };
  if (itemAspectRatio !== undefined) widgetProps.itemAspectRatio = itemAspectRatio;
  else if (childAspectRatio !== undefined) widgetProps.itemAspectRatio = childAspectRatio;
  return ListView({ ...widgetProps }, { widgetName: "GridView" });
};

export default GridView;
