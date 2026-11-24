/**
 * @file Container.js
 * @description General-purpose surface container: flex column with overflow and
 * the theme's surface background by default.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";

export const Container = (props = {}) => {
  const {
    display = "flex",
    flexDirection = "column",
    overflow = "auto",
    boxSizing = "border-box",
    bgColor = colors.surface,
    backgroundColor,
    expand,
    flex,
    flexGrow,
    flexShrink,
    unstyled = false,
    tag = "div",
    ...rest
  } = props;

  if (unstyled) {
    return WidgetFactory({
      tag,
      widgetName: "Container",
      ...rest,
    });
  }

  const flexDefaults =
    flex === undefined && flexGrow === undefined && flexShrink === undefined
      ? { flexShrink: 0 }
      : { flex, flexGrow, flexShrink };

  const expandProps = expand ? { flex: 1, flexShrink: 1 } : {};

  return WidgetFactory({
    tag,
    widgetName: "Container",
    display,
    flexDirection,
    overflow,
    boxSizing,
    backgroundColor: backgroundColor ?? bgColor,
    ...flexDefaults,
    ...expandProps,
    ...rest,
  });
};

export default Container;
