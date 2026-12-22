/**
 * @file ReorderableList.js
 * @description A vertical list whose rows can be dragged into a new order:
 * the row follows the pointer, an insertion line shows the target, and
 * onReorder(from, to) reports the result. The list is controlled: the app
 * re-renders with the new order. The handle also reorders with the keyboard.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";
import { Icon } from "./Icon.js";

const REORDER_KEYS = ["items", "children", "renderItem", "onReorder"];

/** CSS pixels per framework unit, for the measured drag offset. */
const pxPerRem = () => {
  if (typeof document === "undefined" || typeof getComputedStyle !== "function") return 16;
  const root = parseFloat(getComputedStyle(document.documentElement).fontSize);
  return root > 0 ? root : 16;
};

/**
 * A reorderable vertical list.
 *
 * @param {Object} [props]
 * @param {Array} [props.items=[]] - Values laid out by renderItem (or widgets as-is).
 * @param {Array} [props.children] - Pre-rendered rows, used when items is empty.
 * @param {Function} [props.renderItem] - `(item, index) => Widget`.
 * @param {Function} [props.onReorder] - Called with `(from, to)` when a row is
 *   dropped in another slot; `to` is the final index after the move.
 * @param {number} [props.gap=8] - Space between rows.
 * @param {string} [props.handleColor] - Ink of the drag handle.
 * @returns {HTMLElement} The list.
 */
export const ReorderableList = (props = {}) => {
  let {
    items = [],
    children,
    renderItem,
    onReorder,
    gap = 8,
    handleColor = colors.textSecondary,
    ...rest
  } = props;

  const list = WidgetFactory({
    tag: "div",
    widgetName: "ReorderableList",
    display: "flex",
    flexDirection: "column",
    gap,
    position: "relative",
    ...rest,
  });

  const indicator = WidgetFactory({
    tag: "div",
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: colors.primary,
    borderRadius: 4,
    display: "none",
    pointerEvents: "none",
    zIndex: 3,
  });
  indicator.setAttribute("data-fb-reorder-indicator", "");

  let drag = null;

  const endDrag = (event) => {
    if (!drag) return;
    if (event && event.pointerId !== undefined && event.pointerId !== drag.pointerId) return;
    const { row, handle, from, to, pointerId } = drag;
    handle.removeEventListener("pointermove", onDragMove);
    handle.removeEventListener("pointerup", endDrag);
    handle.removeEventListener("pointercancel", endDrag);
    try {
      handle.releasePointerCapture(pointerId);
    } catch (error) {
      // A synthetic pointer was never captured.
    }
    row.style.transform = "";
    row.style.zIndex = "";
    indicator.style.display = "none";
    drag = null;
    if (event && event.type === "pointerup" && to !== from && typeof onReorder === "function") {
      onReorder(from, to);
    }
  };

  const onDragMove = (event) => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    event.preventDefault();
    const delta = event.clientY - drag.startY;
    drag.row.style.transform = "translateY(" + toREM(delta / pxPerRem()) + ")";
    const origin = drag.rects[drag.from];
    const center = origin.top + origin.height / 2 + delta;
    let target = drag.from;
    for (let i = 0; i < drag.rects.length; i++) {
      if (i === drag.from) continue;
      const mid = drag.rects[i].top + drag.rects[i].height / 2;
      if (i < drag.from && center < mid) {
        target = i;
        break;
      }
      if (i > drag.from && center > mid) target = i;
    }
    drag.to = target;
    const rect = drag.rects[target];
    indicator.style.display = "block";
    indicator.style.top = toREM(
      ((target > drag.from ? rect.bottom : rect.top) - drag.listTop) / pxPerRem(),
    );
  };

  const startDrag = (event, index, row, handle) => {
    if (drag) return;
    if (event.button !== undefined && event.button !== 0) return;
    event.preventDefault();
    const rows = [...list.querySelectorAll("[data-fb-reorder-row]")];
    drag = {
      from: index,
      to: index,
      row,
      handle,
      pointerId: event.pointerId,
      startY: event.clientY,
      rects: rows.map((el) => el.getBoundingClientRect()),
      listTop: list.getBoundingClientRect().top,
    };
    row.style.zIndex = "2";
    try {
      handle.setPointerCapture(event.pointerId);
    } catch (error) {
      // Synthetic pointers cannot be captured; the listeners still work.
    }
    handle.addEventListener("pointermove", onDragMove);
    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);
  };

  /** The rows to paint, from items + renderItem or from pre-rendered children. */
  const rowsOf = () => {
    const hasItems = Array.isArray(items) ? items.length > 0 : items !== undefined && items !== null;
    const source = hasItems ? items : children;
    if (source === undefined || source === null) return [];
    const entries = Array.isArray(source) ? source : [source];
    return typeof renderItem === "function"
      ? entries.map((item, index) => renderItem(item, index))
      : entries;
  };

  const paint = () => {
    if (drag) endDrag();
    list.replaceChildren(indicator);
    rowsOf().forEach((content, index) => {
      const row = WidgetFactory({
        tag: "div",
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: 8,
        borderRadius: 8,
        backgroundColor: colors.surface,
        boxSizing: "border-box",
        transition: "transform 120ms ease",
      });
      row.setAttribute("data-fb-reorder-row", "");
      row.appendChild(WidgetFactory({ tag: "div", flex: 1, minWidth: 0, child: content }));

      const handle = WidgetFactory({
        tag: "button",
        type: "button",
        "aria-label": "Reordenar",
        width: 40,
        height: 40,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        border: "none",
        backgroundColor: "transparent",
        cursor: "grab",
        flexShrink: 0,
        child: Icon({ name: "drag_handle", size: 20, color: handleColor }),
        onKeyDown: (event) => {
          const rowCount = list.querySelectorAll("[data-fb-reorder-row]").length;
          if (event.key === "ArrowUp" && index > 0) {
            event.preventDefault();
            if (typeof onReorder === "function") onReorder(index, index - 1);
          } else if (event.key === "ArrowDown" && index < rowCount - 1) {
            event.preventDefault();
            if (typeof onReorder === "function") onReorder(index, index + 1);
          }
        },
      });
      handle.setAttribute("data-fb-reorder-handle", "");
      handle.addEventListener("pointerdown", (event) => startDrag(event, index, row, handle));
      row.appendChild(handle);
      list.appendChild(row);
    });
  };
  paint();

  composeUpdate(list, REORDER_KEYS, (next) => {
    if (next.items !== undefined) items = next.items;
    if (next.children !== undefined) children = next.children;
    if (next.renderItem !== undefined) renderItem = next.renderItem;
    if (next.onReorder !== undefined) onReorder = next.onReorder;
    paint();
  });

  list.onUnmount(() => endDrag());
  return list;
};

export default ReorderableList;
