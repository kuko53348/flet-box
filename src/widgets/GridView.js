/**
 * @file GridView.js
 * @description A real CSS grid: cells flow into a fixed number of columns
 * and every cell is in the DOM (no virtualization, no scroll viewport of its
 * own). Rows size themselves to their content unless `itemHeight` pins
 * every row to the same height, or `itemAspectRatio` derives each row's
 * height from the column width — the way a classic grid view sizes its
 * cells square by default. Either way a cell fits its grid area exactly —
 * larger content is clipped to it instead of spilling over the neighbours,
 * and smaller content stretches to fill it.
 *
 * The grid takes its items either way a list can be written: as data plus a
 * builder, or as the cells themselves. `columns` is the only decision that
 * cannot be inferred — the number of columns is fixed, and each cell is a
 * fraction of the container, so the grid adapts to the width it is given
 * rather than to a breakpoint.
 *
 * This used to be a `ListView` with `wrapItems`: a virtualized scroll area
 * with fixed 150-unit slots that only painted the visible cells. Anything
 * that needed the cells in the layout (measuring them, editing them on a
 * canvas, letting a row grow to its tallest cell) fought that machinery, so
 * the widget is now a plain `display: grid` container. `crossAxisCount` and
 * `itemSize` keep working as deprecated aliases of `columns` and
 * `itemHeight`; the `ListView`-only props (virtualization, pull-to-refresh,
 * infinite scroll) no longer apply and are ignored.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { releaseGridLayout, retainGridLayout } from "../utils/gridLayout.js";
import { toREM } from "../utils/units.js";

/**
 * Number of columns → `grid-template-columns`. A string is used verbatim, so
 * `repeat(auto-fill, minmax(160px, 1fr))` and friends stay available to
 * whoever wants a responsive track list instead of a fixed count.
 *
 * @param {number|string} columns - Column count or track list.
 * @returns {string} The `grid-template-columns` value.
 */
const templateFor = (columns) => {
  if (typeof columns === "string" && columns.trim()) return columns;
  const count = Math.max(1, Math.floor(Number(columns) || 1));
  return `repeat(${count}, minmax(0, 1fr))`;
};

/**
 * Whether rows are pinned to one height. `undefined`, `null`, `""`, `"auto"`
 * and `0` all mean natural rows: each row is as tall as its tallest cell.
 *
 * @param {number|string|null|undefined} itemHeight - Row height in framework units, or a CSS value.
 * @returns {boolean} True when every row gets the pinned height.
 */
const hasRowHeight = (itemHeight) =>
  itemHeight != null && itemHeight !== "" && itemHeight !== "auto" && itemHeight !== 0;

export const GridView = (props = {}) => {
  const {
    columns,
    crossAxisCount,
    spacing,
    gap: gapProp,
    itemHeight,
    itemSize,
    itemAspectRatio,
    childAspectRatio,
    data,
    renderItem,
    children,
    child,
    gridAutoRows,
    display = "grid",
    width = "100%",
    height = "auto",
    boxSizing = "border-box",
    ...rest
  } = props;

  // Live grid state, kept current by `update()` so a partial update
  // (`update({ columns: 3 })`) recomputes only what changed.
  const state = {
    columns: columns ?? crossAxisCount ?? 2,
    gap: gapProp ?? spacing ?? 8,
    itemHeight: itemHeight ?? itemSize,
    itemAspectRatio: itemAspectRatio ?? childAspectRatio,
    gridAutoRows: gridAutoRows ?? null,
    data: data ?? null,
    renderItem: renderItem ?? null,
    children: children ?? child,
  };

  const buildCells = () => {
    const source =
      state.data ??
      (state.children == null ? [] : Array.isArray(state.children) ? state.children : [state.children]);
    const list = Array.isArray(source) ? source : [source];
    return state.renderItem ? list.map((item, index) => state.renderItem(item, index)) : list;
  };

  // Row height, in priority order: an explicit `itemHeight` always wins.
  // Otherwise `itemAspectRatio` sizes each cell from its column width via
  // the `--fb-grid-cell-aspect` variable the rule above reads: the track
  // gives the width, the ratio transfers it to a height. (A percentage
  // `grid-auto-rows` would resolve against the container's indefinite
  // height and collapse to auto, so the proportion has to live on the
  // items.) Neither means natural rows.
  const rowHeightValue = () =>
    hasRowHeight(state.itemHeight) ? state.itemHeight : (state.gridAutoRows ?? undefined);
  const applyAspect = () => {
    const ratio = Number(state.itemAspectRatio);
    if (ratio > 0) grid.style.setProperty("--fb-grid-cell-aspect", String(ratio));
    else grid.style.removeProperty("--fb-grid-cell-aspect");
  };

  // Flat props only: the container is a plain `display: grid` box whose
  // tracks and gutter come from `columns`/`gap`, and whose rows are pinned
  // by `gridAutoRows` only when `itemHeight`/`itemAspectRatio` asks for it.
  const initialRowHeight = rowHeightValue();
  const grid = WidgetFactory({
    tag: "div",
    widgetName: "GridView",
    display,
    width,
    height,
    boxSizing,
    gridTemplateColumns: templateFor(state.columns),
    gap: state.gap,
    ...(initialRowHeight != null ? { gridAutoRows : initialRowHeight } : {}),
    ...rest,
    children: buildCells(),
  });
  retainGridLayout();
  grid.setAttribute("data-fb-grid", "");
  applyAspect();
  if (typeof grid.onUnmount === "function") grid.onUnmount(releaseGridLayout);

  const rebuildCells = () => {
    grid.replaceChildren(...buildCells());
  };

  const applyGrid = (patch = {}) => {
    // `undefined` means "not in this update" for every owned key: a partial
    // update must never collapse columns/gap back to a fallback.
    if (patch.columns !== undefined) state.columns = patch.columns;
    else if (patch.crossAxisCount !== undefined) state.columns = patch.crossAxisCount;
    if (patch.gap !== undefined) state.gap = patch.gap;
    else if (patch.spacing !== undefined) state.gap = patch.spacing;
    if (patch.itemHeight !== undefined) state.itemHeight = patch.itemHeight;
    else if (patch.itemSize !== undefined) state.itemHeight = patch.itemSize;
    if (patch.itemAspectRatio !== undefined) state.itemAspectRatio = patch.itemAspectRatio;
    else if (patch.childAspectRatio !== undefined) state.itemAspectRatio = patch.childAspectRatio;
    if (patch.gridAutoRows !== undefined) state.gridAutoRows = patch.gridAutoRows;

    let cellsChanged = false;
    if ("data" in patch && patch.data !== undefined) {
      state.data = patch.data;
      cellsChanged = true;
    }
    if ("renderItem" in patch && patch.renderItem !== undefined) {
      state.renderItem = patch.renderItem;
      cellsChanged = true;
    }
    if ("children" in patch && patch.children !== undefined) {
      // Explicit cells win from now on: forget the dataset so a later
      // renderItem/data update cannot resurrect construction-time cells.
      state.children = patch.children;
      state.data = null;
      cellsChanged = true;
    } else if ("child" in patch && patch.child !== undefined) {
      state.children = patch.child;
      state.data = null;
      cellsChanged = true;
    }

    grid.style.gridTemplateColumns = templateFor(state.columns);
    grid.style.gap = typeof state.gap === "number" ? toREM(state.gap) : state.gap;
    const rowHeight = rowHeightValue();
    grid.style.gridAutoRows =
      rowHeight == null ? "" : typeof rowHeight === "number" ? toREM(rowHeight) : String(rowHeight);
    applyAspect();

    if (cellsChanged) rebuildCells();
  };

  composeUpdate(
    grid,
    [
      "columns",
      "crossAxisCount",
      "spacing",
      "gap",
      "itemHeight",
      "itemSize",
      "itemAspectRatio",
      "childAspectRatio",
      "gridAutoRows",
      "data",
      "renderItem",
      "children",
      "child",
    ],
    applyGrid,
  );

  // The dataset stays readable (and replaceable) like it was on the
  // ListView-backed grid: `grid.data` and `grid.updateData(next)` rebuild
  // the cells through the same `renderItem`.
  Object.defineProperty(grid, "data", {
    configurable: true,
    get: () => state.data ?? [],
    set: (value) => {
      state.data = value;
      rebuildCells();
    },
  });
  grid.updateData = (nextData) => {
    state.data = nextData;
    rebuildCells();
  };

  return grid;
};

export default GridView;
