/**
 * @file Container.js
 * @description General-purpose surface container: flex column with overflow and
 * a transparent background by default (it paints nothing it was not given, so
 * the surface behind it shows through).
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";

export const Container = (props = {}, childrenArg) => {
  const {
    display = "flex",
    flexDirection = "column",
    overflow = "auto",
    boxSizing = "border-box",
    bgColor = "transparent",
    expand,
    flex,
    flexGrow,
    flexShrink,
    ...rest
  } = props;

  // Container paints `overflow: auto`, and a flex item whose overflow is not
  // `visible` has an automatic minimum size of zero — so by default it shrank
  // to nothing inside a column that overflows. Opting into the flex shorthand
  // still wins, which is how a stretchable body keeps working.
  const flexDefaults =
    flex === undefined && flexGrow === undefined && flexShrink === undefined
      ? { flexShrink: 0 }
      : { flex, flexGrow, flexShrink };

  // FIX [CONTAINER-1]: `expand` was documented but never applied.
  // `true` maps to `flex: 1`; a number is the flex grow itself, so
  // `expand: 2` really grows twice as fast as `expand: 1`. Either way it
  // only fills fields the caller did not set explicitly.
  const expandProps =
    expand === undefined || expand === false
      ? {}
      : {
          ...(flex === undefined ? { flex: expand === true ? 1 : expand } : {}),
          ...(flexShrink === undefined ? { flexShrink: 1 } : {}),
        };

  return WidgetFactory({
    tag: "div",
    widgetName: "Container",
    display: display,
    flexDirection: flexDirection,
    overflow: overflow,
    boxSizing: boxSizing,
    backgroundColor: bgColor,
    ...(childrenArg !== undefined && rest.child === undefined && rest.children === undefined
      ? { children: Array.isArray(childrenArg) ? childrenArg : [childrenArg] }
      : {}),
    ...flexDefaults,
    ...expandProps,
    ...rest,
  });
};

export default Container;
