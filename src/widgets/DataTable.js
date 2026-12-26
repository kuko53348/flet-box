/**
 * @file DataTable.js
 * @description Table renderer with configurable columns and rows.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { Checkbox } from "./Checkbox.js";
import { Text } from "./Text.js";

import { toREM } from "../utils/units.js";
import { watchResize } from "../utils/resizeWatcher.js";

export const DataTable = (props = {}) => {
  let {
    columns,
    rows,
    striped = true,
    hoverable = true,
    bordered = true,
    onRowClick,

    // ========== COLOR PROPS ==========
    headerBgColor = colors.gray100,
    headerTextColor = colors.text,
    headerFontWeight = "bold",
    headerFontSize = 14,

    rowBgColor = "transparent",
    rowTextColor = colors.text,
    rowFontSize = 14,

    stripedRowBgColor = colors.gray50,

    hoverRowBgColor = `${colors.primary}10`,

    borderColor = colors.border,
    borderWidth = 1,

    // A padding the caller can hand as `8`, `"8px 12px"` or `"1rem"`: every
    // write below goes through toREM, which scales the first two and leaves the
    // third alone. Written straight to `style`, a bare number is an invalid CSS
    // value the browser drops, and a string is a frozen pixel.
    cellPadding = "8px 12px",
    headerCellPadding = 12,

    // ========== OTHER PROPS ==========
    sortable = true,
    // States: nothing yet, still arriving, and picking rows.
    loading = false,
    emptyText = "No data",
    selectable = false,
    selectedRows = [],
    onSelectionChange,
    ...rest
  } = props;

  // A table is columns plus rows, and callers write both in two shapes: a
  // column as a string or `{ key, label }`, and a row as an object keyed by the
  // column or as an array of cells. Normalising once here means the header, the
  // body and updateData all read the same pair.
  const normalizeColumns = (list) =>
    (Array.isArray(list) ? list : []).map((col, index) =>
      typeof col === "string"
        ? { key: col, label: col }
        : col && typeof col === "object"
          ? {
              ...col,
              key: col.key ?? String(index),
              label: col.label ?? String(col.key ?? index),
            }
          : { key: String(index), label: String(index) },
    );
  const normalizeRows = (list, cols) =>
    (Array.isArray(list) ? list : []).map((row) =>
      Array.isArray(row)
        ? Object.fromEntries(cols.map((col, i) => [col.key, row[i]]))
        : row == null
          ? {}
          : row,
    );

  let columnList = normalizeColumns(columns);
  let rowList = normalizeRows(rows, columnList);

  let isLoading = Boolean(loading);
  const selectionOn = Boolean(selectable);
  const toIndexSet = (list) =>
    new Set((Array.isArray(list) ? list : [list]).filter((n) => Number.isInteger(n)));
  let selectedSet = toIndexSet(selectedRows);
  let selectHandler = onSelectionChange;
  let rowBoxes = [];
  let selectAllBox = null;

  // Header-click sorting: the columns are buttons in disguise — a table
  // whose headers do nothing forces the reader to scan unsorted rows. The
  // direction is announced with an arrow and aria-sort; sorting is a view
  // over rowList, so updateData keeps the active order.
  let sortState = { key: null, dir: 1 };
  const cellValue = (row, col, colIndex) => {
    if (row == null) return undefined;
    return row[col.key] !== undefined ? row[col.key] : Object.values(row)[colIndex];
  };
  // One collator for the table, not one per comparison: localeCompare with
  // options builds an Intl.Collator on every call of a large sort.
  let collator = null;
  try {
    collator = typeof Intl !== "undefined" ? new Intl.Collator(undefined, { numeric: true }) : null;
  } catch (e) { collator = null; }
  const compareValues = (a, b) => {
    const na = Number(a);
    const nb = Number(b);
    if (a !== "" && b !== "" && a != null && b != null && Number.isFinite(na) && Number.isFinite(nb)) {
      return na - nb;
    }
    const sa = String(a ?? "");
    const sb = String(b ?? "");
    // numeric: "row10" must sort after "row2", not before it.
    return collator ? collator.compare(sa, sb) : sa.localeCompare(sb, undefined, { numeric: true });
  };
  const sortedRows = (list) => {
    if (!sortable || !sortState.key) return list;
    const colIndex = columnList.findIndex((c) => c.key === sortState.key);
    if (colIndex < 0) return list;
    const col = columnList[colIndex];
    // A column can lose its sortable opt-in via updateColumns while it is the
    // active sort key: it must stop sorting, not keep a hidden active sort.
    if (!columnSortable(col)) return list;
    return [...list].sort(
      (ra, rb) => sortState.dir * compareValues(cellValue(ra, col, colIndex), cellValue(rb, col, colIndex)),
    );
  };
  const columnSortable = (col) =>
    sortable && !(typeof col !== "string" && col.sortable === false);

  // Main container with WidgetFactory
  const container = WidgetFactory({
    widgetName: "DataTable",
    width: "100%",
    overflowX: "auto",
    ...rest,
  });

  // Createste table element
  const table = document.createElement("table");
  table.style.width = "100%";
  // Fixed layout: columns share the container width instead of sizing to
  // their longest unbroken token, which pushed the table (and page) wide.
  table.style.tableLayout = "fixed";
  table.style.borderCollapse = "collapse";
  table.style.border = bordered
    ? `${borderWidth}px solid ${borderColor}`
    : "none";

  // ========== HEADER ==========
  let thead = document.createElement("thead");
  let headerCells = [];

  const refreshHeaderArrows = () => {
    for (const { th, arrow, col } of headerCells) {
      const active = sortState.key === col.key;
      arrow.textContent = active ? (sortState.dir === 1 ? " ▲" : " ▼") : "";
      if (active) th.setAttribute("aria-sort", sortState.dir === 1 ? "ascending" : "descending");
      else th.removeAttribute("aria-sort");
    }
  };

  const toggleSort = (key) => {
    if (sortState.key === key) sortState.dir = sortState.dir === 1 ? -1 : 1;
    else sortState = { key, dir: 1 };
    const fresh = buildBody();
    table.replaceChild(fresh, tbody);
    tbody = fresh;
    refreshHeaderArrows();
  };

  const buildHeader = () => {
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    headerCells = [];
    selectAllBox = null;
    if (selectionOn) {
      const th = document.createElement("th");
      th.setAttribute("scope", "col");
      th.style.padding = toREM(headerCellPadding);
      th.style.borderBottom = bordered ? `2px solid ${borderColor}` : "none";
      th.style.backgroundColor = headerBgColor;
      selectAllBox = Checkbox({
        label: "Todo",
        checked: rowList.length > 0 && selectedSet.size === rowList.length,
        onPress: (checked) => {
          selectedSet = checked ? new Set(rowList.map((_, index) => index)) : new Set();
          syncSelection();
          emitSelection();
        },
      });
      th.appendChild(selectAllBox);
      headerRow.appendChild(th);
    }
    for (const col of columnList) {
      const th = document.createElement("th");
      th.setAttribute("scope", "col");
      th.appendChild(document.createTextNode(typeof col === "string" ? col : col.label));
      const arrow = document.createElement("span");
      th.appendChild(arrow);
      th.style.padding = toREM(headerCellPadding);
      th.style.textAlign = "left";
      th.style.overflowWrap = "anywhere";
      th.style.borderBottom = bordered ? `2px solid ${borderColor}` : "none";
      th.style.backgroundColor = headerBgColor;
      th.style.color = headerTextColor;
      th.style.fontWeight = headerFontWeight;
      th.style.fontSize =
        typeof headerFontSize === "number"
          ? toREM(headerFontSize)
          : headerFontSize;

      // Custom alignment per column
      if (typeof col !== "string" && col.align) {
        th.style.textAlign = col.align;
      }

      if (columnSortable(col)) {
        th.style.cursor = "pointer";
        th.addEventListener("click", () => toggleSort(col.key));
        // A sortable header that only a mouse can operate is a sort the
        // keyboard never gets: make it a tab stop with Enter/Space activation.
        th.tabIndex = 0;
        th.addEventListener("keydown", (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggleSort(col.key);
          }
        });
      }
      headerCells.push({ th, arrow, col });
      headerRow.appendChild(th);
    }
    head.appendChild(headerRow);
    refreshHeaderArrows();
    return head;
  };

  thead = buildHeader();
  table.appendChild(thead);

  // ========== BODY ==========
  // `let`, not `const`: `updateData` replaces the body and must re-point here,
  // otherwise the second call tries to replace an already-detached node.
  let tbody;

  const emitSelection = () => {
    if (typeof selectHandler === "function") {
      selectHandler([...selectedSet].sort((a, b) => a - b));
    }
  };
  const syncSelection = () => {
    rowBoxes.forEach(({ index, box }) => box.setChecked(selectedSet.has(index), false));
    if (selectAllBox) {
      const all = rowList.length > 0 && selectedSet.size === rowList.length;
      selectAllBox.setChecked(all, false);
      selectAllBox.setIndeterminate(!all && selectedSet.size > 0, false);
    }
  };

  const buildBody = () => {
    const body = document.createElement("tbody");
    rowBoxes = [];
    const span = Math.max(1, columnList.length + (selectionOn ? 1 : 0));
    // Loading and empty are rows of their own: a table that renders nothing
    // looks broken, and one that keeps old rows under a spinner lies.
    if (isLoading || rowList.length === 0) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = span;
      td.style.padding = toREM(cellPadding);
      td.style.textAlign = "center";
      td.style.color = colors.textSecondary;
      td.style.fontSize = toREM(rowFontSize);
      const message = isLoading ? "Cargando…" : emptyText;
      const text = Text({ text: message, size: rowFontSize, color: colors.textSecondary });
      if (isLoading) td.setAttribute("role", "status");
      td.appendChild(text);
      tr.appendChild(td);
      body.appendChild(tr);
      if (isLoading) table.setAttribute("aria-busy", "true");
      else table.removeAttribute("aria-busy");
      return body;
    }
    table.removeAttribute("aria-busy");
    sortedRows(rowList).forEach((row, index) => {
      // `index` is the displayed (sorted) position, used for striping; the
      // click callback reports the row's index in the caller's data instead.
      const originalIndex = rowList.indexOf(row);
      const tr = document.createElement("tr");

      // Row background color (striped or normal)
      if (striped && index % 2 === 1) {
        tr.style.backgroundColor = stripedRowBgColor;
      } else {
        tr.style.backgroundColor = rowBgColor;
      }

      // Hover effect
      if (hoverable) {
        tr.style.transition = "background-color 0.2s";
        tr.addEventListener("mouseenter", () => {
          tr.style.backgroundColor = hoverRowBgColor;
        });
        tr.addEventListener("mouseleave", () => {
          tr.style.backgroundColor =
            striped && index % 2 === 1 ? stripedRowBgColor : rowBgColor;
        });
      }

      // Row click handler
      if (onRowClick) {
        tr.style.cursor = "pointer";
        // Keyboard operable: the row is a tab stop and Enter/Space activate it,
        // so a clickable row is not mouse-only.
        tr.tabIndex = 0;
        tr.setAttribute("role", "row");
        tr.setAttribute("aria-label", `Fila ${(originalIndex >= 0 ? originalIndex : index) + 1}`);
        tr.addEventListener("click", () => onRowClick(row, originalIndex >= 0 ? originalIndex : index));
        tr.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onRowClick(row, originalIndex >= 0 ? originalIndex : index);
          }
        });
      }

      if (selectionOn) {
        const selectTd = document.createElement("td");
        selectTd.style.padding = toREM(cellPadding);
        selectTd.style.borderBottom = bordered ? `${borderWidth}px solid ${borderColor}` : "none";
        const box = Checkbox({
          // A cell has no room for visible words: the row is the context, and
          // the name says which row for a screen reader.
          "aria-label": `Seleccionar fila ${(originalIndex >= 0 ? originalIndex : index) + 1}`,
          checked: selectedSet.has(originalIndex >= 0 ? originalIndex : index),
          onPress: (checked) => {
            const at = originalIndex >= 0 ? originalIndex : index;
            if (checked) selectedSet.add(at);
            else selectedSet.delete(at);
            syncSelection();
            emitSelection();
          },
        });
        rowBoxes.push({ index: originalIndex >= 0 ? originalIndex : index, box });
        selectTd.appendChild(box);
        tr.appendChild(selectTd);
      }

      // Cells
      columnList.forEach((col, colIndex) => {
        const td = document.createElement("td");
        const key = col.key;
        // A row object whose keys do not match the columns still has its values
        // in order: the positional fallback shows the data instead of an empty
        // cell nobody can explain.
        const value = cellValue(row, col, colIndex);

        td.textContent = value !== undefined ? String(value) : "";
        td.style.padding = toREM(cellPadding);
        td.style.overflowWrap = "anywhere";
        td.style.borderBottom = bordered ? `${borderWidth}px solid ${borderColor}` : "none";
        td.style.color = rowTextColor;
        td.style.fontSize =
          toREM(rowFontSize);

        // Custom alignment per column
        if (typeof col !== "string" && col.align) {
          td.style.textAlign = col.align;
        }

        // Custom formatter per column
        if (
          typeof col !== "string" &&
          col.format &&
          typeof col.format === "function"
        ) {
          const formatted = col.format(value, row);
          td.textContent = formatted == null ? "" : String(formatted);
        }

        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
    return body;
  };

  tbody = buildBody();
  table.appendChild(tbody);

  container.appendChild(table);

  // ========== PUBLIC METHODS ==========

  // Update table data
  container.updateData = (newRows) => {
    rowList = normalizeRows(newRows, columnList);

    const newTbody = buildBody();
    table.replaceChild(newTbody, tbody);
    // Re-point at the live node, otherwise the next call replaces an already
    // detached node and throws NotFoundError.
    tbody = newTbody;
  };

  container.getSelected = () => [...selectedSet].sort((a, b) => a - b);
  container.setSelected = (list) => {
    selectedSet = toIndexSet(list);
    syncSelection();
  };
  container.setLoading = (next) => {
    isLoading = Boolean(next);
    const fresh = buildBody();
    table.replaceChild(fresh, tbody);
    tbody = fresh;
  };

  // Update table columns
  container.updateColumns = (newColumns) => {
    columnList = normalizeColumns(newColumns);

    // The sorted column may be gone, or newly opted out of sorting: drop the
    // stale sort state here, so no arrow/aria-sort survives on the new header
    // and re-adding the key later does not resurrect a forgotten sort.
    const activeCol = columnList.find((c) => c.key === sortState.key);
    if (sortState.key && (!activeCol || !columnSortable(activeCol))) {
      sortState = { key: null, dir: 1 };
    }

    const newThead = buildHeader();
    table.replaceChild(newThead, thead);
    // Same reason as the body: the next update must replace the live header,
    // not the detached node the first update removed.
    thead = newThead;

    // Rebuild body with existing rows
    container.updateData(rowList);
  };

  // `update({rows})` / `update({columns})` route to the same rebuild paths as
  // the imperative methods instead of landing as junk styles on the root.
  composeUpdate(container, ["rows", "columns", "onRowClick", "sortable", "loading", "selectedRows"], (next) => {
    const handlerChanged = next.onRowClick !== undefined;
    if (handlerChanged) onRowClick = next.onRowClick;
    let rebuilt = false;
    if (next.sortable !== undefined) {
      sortable = Boolean(next.sortable);
      if (!sortable) sortState = { key: null, dir: 1 };
      container.updateColumns(columnList);
      rebuilt = true;
    }
    if (next.columns !== undefined) {
      container.updateColumns(next.columns);
      rebuilt = true;
    }
    if (next.rows !== undefined) {
      container.updateData(next.rows);
      rebuilt = true;
    }
    if (next.loading !== undefined) container.setLoading(next.loading);
    if (next.selectedRows !== undefined) container.setSelected(next.selectedRows);
    if (handlerChanged && !rebuilt) container.updateData(rowList);
  });

  // Below a phone width the table must scroll instead of crushing every
  // column into a sliver: give it a min-width and let the container's
  // overflowX auto engage. Desktop keeps the full-width fixed layout.
  // Applied outside the ResizeObserver callback (next frame) and only when the
  // mobile/desktop state changes: writing minWidth inside the callback moved
  // the table height inside the same delivery and Chrome reported a
  // "ResizeObserver loop completed with undelivered notifications" error.
  let mobileRaf = 0;
  let lastMobile = null;
  const applyMobileTable = () => {
    if (mobileRaf) cancelAnimationFrame(mobileRaf);
    mobileRaf = requestAnimationFrame(() => {
      mobileRaf = 0;
      const mobile = container.clientWidth > 0 && container.clientWidth < 600;
      if (mobile === lastMobile) return;
      lastMobile = mobile;
      table.style.minWidth = mobile ? toREM(600) : "";
    });
  };
  applyMobileTable();
  const stopWatchingResize = watchResize(container, applyMobileTable);
  if (typeof container.onUnmount === "function") {
    container.onUnmount(() => {
      if (mobileRaf) cancelAnimationFrame(mobileRaf);
      stopWatchingResize();
    });
  }

  return container;
};

export default DataTable;
