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
    flexDirection,
    direction,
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

  const resolvedDirection = flexDirection ?? direction ?? "column";

  if (unstyled) {
    const passthrough = { ...rest };
    if (props.display !== undefined) passthrough.display = display;
    if (props.flexDirection !== undefined || props.direction !== undefined) passthrough.flexDirection = resolvedDirection;
    if (props.overflow !== undefined) passthrough.overflow = overflow;
    if (props.boxSizing !== undefined) passthrough.boxSizing = boxSizing;
    if (props.bgColor !== undefined || props.backgroundColor !== undefined) {
      passthrough.backgroundColor = backgroundColor ?? bgColor;
    }
    if (expand) { passthrough.flex = 1; passthrough.flexShrink = 1; }
    else {
      if (props.flex !== undefined) passthrough.flex = flex;
      if (props.flexGrow !== undefined) passthrough.flexGrow = flexGrow;
      if (props.flexShrink !== undefined) passthrough.flexShrink = flexShrink;
    }
    return WidgetFactory({
      tag,
      widgetName: "Container",
      ...passthrough,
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
    flexDirection: resolvedDirection,
    overflow,
    boxSizing,
    backgroundColor: backgroundColor ?? bgColor,
    ...flexDefaults,
    ...expandProps,
    ...rest,
  });
};

export default Container;
