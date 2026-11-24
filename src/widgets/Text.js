/**
 * @file Text.js
 * @description Text rendering with heading types and inline styles
 * (bold/italic/underline/strikethrough/code), built on a single factory root.
 */
import { WidgetFactory } from "../widget-factory/index.js";
import { colors } from "../utils/themes.js";

const styleMap = {
  bold: "strong",
  italic: "em",
  underline: "u",
  strikethrough: "del",
  mark: "mark",
  small: "small",
  code: "code",
};

export const Text = (props) => {
  let {
    text,
    value,
    children,
    child,
    size = 16,
    color = colors.textSecondary,
    backgroundColor = "transparent",
    weight = "normal",
    align,
    type,
    tag,
    styles: textStyles = [],
    unstyled = false,
    ...rest
  } = props;

  const hasNodes = child !== undefined || (Array.isArray(children) && children.some((c) => c && typeof c === 'object'));
  const textContent = hasNodes ? undefined : (text || value || children || "");

  let baseTag = tag || "span";
  const headingTags = {
    h1: "h1",
    h2: "h2",
    h3: "h3",
    h4: "h4",
    h5: "h5",
    h6: "h6",
    p: "p",
  };
  if (!tag && type && headingTags[type]) baseTag = headingTags[type];

  const safeStyles = Array.isArray(textStyles) ? textStyles : [];

  const cssStyles = unstyled
    ? {}
    : {
        fontSize: size,
        fontWeight: weight,
        color: color,
        backgroundColor: backgroundColor,
        textAlign: align,
        margin: 0,
        padding: 0,
      };

  if (!unstyled) {
    if (type === "h1" || type === "h2") cssStyles.marginBottom = "0.5em";
    if (type === "p") cssStyles.marginBottom = "1em";

    if (
      safeStyles.includes("underline") &&
      safeStyles.includes("strikethrough")
    ) {
      cssStyles.textDecoration = "underline line-through";
    } else if (safeStyles.includes("underline")) {
      cssStyles.textDecoration = "underline";
    } else if (safeStyles.includes("strikethrough")) {
      cssStyles.textDecoration = "line-through";
    }
  }

  let element = WidgetFactory({
    tag: baseTag,
    widgetName: "Text",
    ...(textContent !== undefined ? { text: textContent } : {}),
    ...(child !== undefined ? { child } : {}),
    ...(Array.isArray(children) && hasNodes ? { children } : {}),
    ...cssStyles,
    ...rest,
  });

  const orderedStyles = [...safeStyles].reverse();
  for (const style of orderedStyles) {
    const tag = styleMap[style];
    if (tag && style !== "underline" && style !== "strikethrough") {
      const wrapper = WidgetFactory({
        tag: tag,
        margin: 0,
        padding: 0,
        child: element,
      });
      element = wrapper;
    }
  }

  return element;
};

export default Text;
