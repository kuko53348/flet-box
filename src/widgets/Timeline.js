/**
 * @file Timeline.js
 * @description A vertical event track: one dot per event, connected between
 * rows, with a title, a time and a description.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { Text } from "./Text.js";
import { colors } from "../utils/themes.js";

/**
 * A vertical timeline.
 *
 * Each item is `{ title, time, description, active, color, icon }`: the dot
 * takes `color`, or the active accent when `active`, and the connector runs
 * between rows but never under the last one.
 *
 * @param {Object} [props]
 * @param {Array<{ title?: string, time?: string, description?: string, active?: boolean, color?: string }>} [props.items=[]]
 * @param {number} [props.dotSize=12] - Dot diameter, in framework units.
 * @param {string} [props.lineColor] - Connector and idle dot colour.
 * @param {string} [props.activeColor] - Dot colour of an active item.
 * @returns {HTMLElement} The root column.
 */
export const Timeline = (props = {}) => {
  const {
    items = [],
    dotSize = 12,
    lineColor = colors.border,
    activeColor = colors.primary,
    ...rest
  } = props;

  const root = WidgetFactory({
    tag: "div",
    widgetName: "Timeline",
    display: "flex",
    flexDirection: "column",
    width: "100%",
    ...rest,
  });

  const list = (Array.isArray(items) ? items : [items]).filter(Boolean);

  list.forEach((item, index) => {
    const last = index === list.length - 1;
    const dot = WidgetFactory({
      tag: "div",
      width: dotSize,
      height: dotSize,
      borderRadius: 999,
      flexShrink: 0,
      backgroundColor: item.active ? activeColor : item.color || lineColor,
    });

    const railChildren = [dot];
    if (!last) {
      railChildren.push(
        WidgetFactory({
          tag: "div",
          width: 2,
          flex: 1,
          minHeight: 24,
          backgroundColor: lineColor,
        }),
      );
    }

    const rail = WidgetFactory({
      tag: "div",
      width: dotSize,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      flexShrink: 0,
      children: railChildren,
    });

    const contentChildren = [];
    if (item.title) {
      contentChildren.push(
        Text({ text: item.title, size: 14, weight: 600, color: colors.text }),
      );
    }
    if (item.time) {
      contentChildren.push(Text({ text: item.time, size: 12, color: colors.textSecondary }));
    }
    if (item.description) {
      contentChildren.push(
        Text({
          text: item.description,
          size: 14,
          color: colors.textSecondary,
          lineHeight: 1.5,
        }),
      );
    }

    const content = WidgetFactory({
      tag: "div",
      flex: 1,
      minWidth: 0,
      display: "flex",
      flexDirection: "column",
      gap: 4,
      paddingBottom: last ? 0 : 16,
      children: contentChildren,
    });

    root.appendChild(
      WidgetFactory({
        tag: "div",
        display: "flex",
        gap: 12,
        alignItems: "stretch",
        children: [rail, content],
      }),
    );
  });

  return root;
};

export default Timeline;
