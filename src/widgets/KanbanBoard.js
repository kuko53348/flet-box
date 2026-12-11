/**
 * @file KanbanBoard.js
 * @description A board of columns where a card moves from one column to
 * another by dragging it. It composes the primitives the framework already
 * has: `DraggBox` makes a card draggable, `DroppBox` makes a column a target,
 * and the group keeps two boards on one screen from accepting each other's
 * cards.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { composeUpdate } from "../utils/composeUpdate.js";
import { DraggBox } from "./DraggBox.js";
import { DroppBox } from "./DroppBox.js";
import { Column } from "./Column.js";
import { Row } from "./Row.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";
import { toREM } from "../utils/units.js";

/** One group per board instance, so two boards never swap cards. */
let boardCount = 0;

/**
 * A connected column board (kanban).
 *
 * @param {Object} [props]
 * @param {Array<{id: string, title: string, items?: any[]}>} [props.columns=[]]
 *   The columns, in order, with their cards.
 * @param {function(any, object): HTMLElement} [props.renderItem] - Paints one
 *   card; receives the item and its column.
 * @param {function(any, string, string): void} [props.onMove] - Called with the
 *   item, the column it left and the column it entered. The board is
 *   controlled: repaint it by passing new `columns`.
 * @param {string} [props.label="Board"] - Accessible name of the region.
 * @param {number} [props.columnWidth=260] - Width of one column.
 * @param {number} [props.gap=12] - Space between columns.
 * @returns {HTMLElement}
 */
export const KanbanBoard = (props = {}) => {
  const {
    columns = [],
    renderItem = (item) => Text({ text: String(item.title ?? item) }),
    onMove: onMoveProp,
    label = "Board",
    columnWidth: columnWidthProp = 260,
    gap: gapProp = 12,
    ...rest
  } = props;
  let onMove = onMoveProp;
  let columnWidth = columnWidthProp;
  let gap = gapProp;
  const saneColumns = (list) =>
    (Array.isArray(list) ? list : []).filter((c) => c && typeof c === "object");

  const group = `kanban-${++boardCount}`;
  let current = {
    columns: saneColumns(columns),
    renderItem,
  };

  const board = WidgetFactory({
    tag: "div",
    widgetName: "KanbanBoard",
    role: "region",
    "aria-label": String(label),
    display: "flex",
    gap: toREM(gap),
    alignItems: "flex-start",
    overflowX: "auto",
    padding: toREM(4),
    ...rest,
  });

  const paint = () => {
    board.replaceChildren();
    current.columns.forEach((column) => {
      const items = Array.isArray(column.items) ? column.items : [];
      const cards = Column({
        gap: 8,
        width: "100%",
        minHeight: items.length ? 0 : 72,
        children: items.length
          ? items.map((item) => {
              // One throwing renderer painted a blank board; fall back to the
              // item's own title for that card only.
              let rendered;
              try {
                rendered = current.renderItem(item, column);
              } catch (err) {
                console.error("KanbanBoard renderItem:", err);
                rendered = Text({
                  text: item && typeof item === "object" ? String(item.title ?? "") : String(item ?? ""),
                });
              }
              return DraggBox({
                group,
                data: { item, from: column.id },
                cloneOnDrag: true,
                cursor: "grab",
                child: WidgetFactory({
                  tag: "div",
                  padding: 8,
                  borderRadius: 8,
                  backgroundColor: colors.surface,
                  border: `1px solid ${colors.border}`,
                  boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                  child: rendered,
                }),
              });
            })
          : [
              Text({
                text: "Drop a card here",
                size: 12,
                color: colors.textSecondary,
                align: "center",
                padding: "12px 0",
              }),
            ],
      });

      board.appendChild(
        Column({
          // Fluid on narrow screens: a fixed 260px column left dead space /
          // overflow guidance at 360px. `min()` keeps the caller's width as
          // the ceiling while never exceeding the board itself.
          width: `min(${toREM(columnWidth)}, 82%)`,
          flexShrink: 0,
          gap: 8,
          children: [
            Row({
              justifyContent: "space-between",
              alignItems: "center",
              padding: "0 4px",
              children: [
                Text({ text: String(column.title ?? column.id), size: 14, weight: "700", color: colors.text }),
                Text({
                  text: String(items.length),
                  size: 12,
                  weight: "600",
                  color: colors.textSecondary,
                  backgroundColor: colors.primaryBg,
                  borderRadius: 8,
                  padding: "0 8px",
                }),
              ],
            }),
            DroppBox({
              acceptGroups: [group],
              onDrop: (data) => {
                if (!data || data.from === column.id) return;
                onMove?. (data.item, data.from, column.id);
              },
              padding: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderStyle: "dashed",
              borderColor: colors.border,
              bgColor: colors.primaryBg,
              activeBorderColor: colors.primary,
              activeBgColor: `${colors.primary}14`,
              child: cards,
            }),
          ],
        }),
      );
    });
  };
  paint();

  composeUpdate(board, ["columns", "renderItem", "onMove", "label", "columnWidth", "gap"], (next) => {
    if (next.columns !== undefined) current.columns = saneColumns(next.columns);
    if (next.renderItem !== undefined) current.renderItem = next.renderItem;
    if (next.onMove !== undefined) onMove = next.onMove;
    if (next.label !== undefined) {
      board.setAttribute("aria-label", String(next.label ?? "Board"));
    }
    if (next.columnWidth !== undefined) columnWidth = next.columnWidth;
    if (next.gap !== undefined) {
      gap = next.gap;
      board.style.gap = toREM(gap);
    }
    paint();
  });

  return board;
};

export default KanbanBoard;
