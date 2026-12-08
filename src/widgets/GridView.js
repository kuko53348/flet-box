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
import { toREM } from "../utils/units.js";

/** `id` of the injected tag, so a guard can count it after HMR. */
const GRID_STYLE_ID = "fletbox-grid";

/**
 * One rule, no lengths: nothing here scales with the root font size. Every
 * direct child is a cell and fits it exactly: the cell size wins over the
 * child's own (`width`/`height: 100% !important` — the important is what
 * lets the grid override the inline size a widget declares for itself), it
 * may shrink below its content (`min-*: 0`), and anything still sticking
 * out is clipped to the cell. A 300px image in a 160px column fills the
 * column instead of spilling over its neighbours, and a small widget
 * stretches to the whole cell instead of sitting at its own size.
 */
const GRID_RULE = `[data-fb-grid] > * {
  min-width: 0;
  min-height: 0;
  max-width: 100%;
  max-height: 100%;
  width: 100% !important;
  height: 100% !important;
  overflow: hidden;
  aspect-ratio: var(--fb-grid-cell-aspect, auto);
}`;

/** Inject the cell-bounding rule, once per document. */
const ensureGridLayout = () => {
  if (typeof document === "undefined") return;
  if (document.getElementById(GRID_STYLE_ID)) return;
  const style = document.createElement("style");
  style.id = GRID_STYLE_ID;
  style.textContent = GRID_RULE;
  document.head.appendChild(style);
};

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
    data: data ?? null,
    renderItem: renderItem ?? null,
    children,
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
  const rowHeightValue = () => (hasRowHeight(state.itemHeight) ? state.itemHeight : undefined);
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
  ensureGridLayout();
  grid.setAttribute("data-fb-grid", "");
  applyAspect();

  const applyGrid = (patch = {}) => {
    if ("columns" in patch) state.columns = patch.columns;
    else if ("crossAxisCount" in patch) state.columns = patch.crossAxisCount;
    if ("gap" in patch) state.gap = patch.gap;
    else if ("spacing" in patch) state.gap = patch.spacing;
    if ("itemHeight" in patch) state.itemHeight = patch.itemHeight;
    else if ("itemSize" in patch) state.itemHeight = patch.itemSize;
    if ("itemAspectRatio" in patch) state.itemAspectRatio = patch.itemAspectRatio;
    else if ("childAspectRatio" in patch) state.itemAspectRatio = patch.childAspectRatio;

    let cellsChanged = false;
    if ("data" in patch) {
      state.data = patch.data;
      cellsChanged = true;
    }
    if ("renderItem" in patch) {
      state.renderItem = patch.renderItem;
      cellsChanged = true;
    }

    grid.style.gridTemplateColumns = templateFor(state.columns);
    grid.style.gap = typeof state.gap === "number" ? toREM(state.gap) : state.gap;
    const rowHeight = rowHeightValue();
    grid.style.gridAutoRows =
      rowHeight == null ? "" : typeof rowHeight === "number" ? toREM(rowHeight) : String(rowHeight);
    applyAspect();

    if (cellsChanged) grid.update({ children: buildCells() });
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
      "data",
      "renderItem",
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
      grid.update({ children: buildCells() });
    },
  });
  grid.updateData = (nextData) => {
    state.data = nextData;
    grid.update({ children: buildCells() });
  };

  return grid;
};

export default GridView;
